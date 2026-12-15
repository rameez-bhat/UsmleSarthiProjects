import React, { useEffect, useMemo, useState, useRef } from 'react';
import {
  collection, doc, getDoc, getDocs, query, where, limit,
  Timestamp, documentId, setDoc, serverTimestamp, runTransaction
} from 'firebase/firestore';
import {
  Box, Button, Paper, Typography, TextField, MenuItem, Grid,
  Table, TableHead, TableBody, TableRow, TableCell, TableContainer,
  Alert, CircularProgress, Chip, Dialog, DialogTitle, DialogContent, DialogActions
} from '@mui/material';
// CHANGE THIS IMPORT to match the Firebase initialization file in your project.
import { db } from '../../firebase';

const paymentColors = {
  'Paid to Physician': {row:'#e8f5e9',hover:'#c8e6c9',tag:'#2e7d32',text:'#fff'},
  'Due to Physician': {row:'#ffebee',hover:'#ffcdd2',tag:'#c62828',text:'#fff'},
  'Physician Collects Fee': {row:'#fffde7',hover:'#fff9c4',tag:'#fbc02d',text:'#212121'},
  'Needs Verification': {row:'#f5f5f5',hover:'#eeeeee',tag:'#616161',text:'#fff'}
};
const ROTATION_STATUSES = ["Connected with physician", "Rotation started", "Rotation completed", "Rotation postponed", "Rotation confirmed by physician", "No Reply from Student", "Physician not replying", "Rotation canceled.", "Not connected with physician"];
const SAVED_ID = 'physicianpaymentsreport';
const MAX_DAYS = 93;
const MAX_PER_SLOT = 150;
const EMPTY = {
  rotationPeriod: 'month', rotationFrom: '', rotationTo: '',
  duePeriod: 'all', dueFrom: '', dueTo: '',
  physician: '', site: '', student: '', rotationStatus: '',
  studentPaymentStatus: '', physicianPaymentStatus: 'Due to Physician',
  paymentDateFrom: '', paymentDateTo: '', paymentMethod: '', teamMember: ''
};
const dateValue = v => {
  if (!v) return null;
  if (typeof v.toDate === 'function') return v.toDate();
  if (typeof v.seconds === 'number') return new Date(v.seconds * 1000);
  const d = v instanceof Date ? v : new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
};
const dateStr = v => { const d = dateValue(v); return d ? d.toLocaleDateString('en-GB') : ''; };
const iso = d => {
  if (!d) return '';
  const x = dateValue(d);
  if (!x) return '';
  return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`;
};
const money = n => Number(n || 0).toLocaleString('en-US', {style:'currency',currency:'USD'});
const num = n => Number.isFinite(Number(n)) ? Number(n) : 0;
const val = v => typeof v === 'object' && v !== null ? (v.value ?? v.label ?? '') : (v ?? '');
const entries = o => Object.entries(o || {}).filter(([,v]) => v && typeof v === 'object');
const chunk = (xs,n=10) => Array.from({length:Math.ceil(xs.length/n)},(_,i)=>xs.slice(i*n,i*n+n));
const startOf = (d) => new Date(d.getFullYear(),d.getMonth(),d.getDate());
const addDays = (d,n) => {const v = new Date(d);v.setDate(v.getDate()+n);return v;};
function periodRange(period, from, to) {
  const today = startOf(new Date());
  if (period === 'all') return null;
  if (period === 'custom') {
    if (!from || !to) throw new Error('Select both dates for a custom range.');
    const a = startOf(new Date(`${from}T00:00:00`));
    const b = startOf(new Date(`${to}T00:00:00`));
    if (a > b) throw new Error('Start date must not exceed end date.');
    return [a,addDays(b,1)];
  }
  if (period === 'today') return [today,addDays(today,1)];
  if (period === 'week') {
    const monday = addDays(today,-((today.getDay()+6)%7));
    return [monday,addDays(monday,7)];
  }
  if (period === 'month') return [new Date(today.getFullYear(),today.getMonth(),1),new Date(today.getFullYear(),today.getMonth()+1,1)];
  return null;
}
function inRange(v, range) {
  if (!range) return true;
  const d = dateValue(v);
  return !!d && d >= range[0] && d < range[1];
}
const intersect = (a,b) => {
  if (!a) return b;
  if (!b) return a;
  const start = new Date(Math.max(a[0].getTime(),b[0].getTime()));
  const end = new Date(Math.min(a[1].getTime(),b[1].getTime()));
  return start < end ? [start,end] : null;
};
const normalizeStatus = s => {
  const t = String(s || '').toLowerCase();
  if (t.includes('hold')) return 'On Hold';
  if (t.includes('approved')) return 'Approved';
  if (t.includes('paid')) return 'Paid';
  return 'Pending';
};
const getName = u => u?.displayName || u?.name || u?.Name || u?.StudentName || '';
const safeCSV = x => {
  const s = String(x ?? '');
  const guarded = /^[\s]*[=+@\-]/.test(s) ? `'${s}` : s;
  return `"${guarded.replace(/"/g,'""')}"`;
};
function exportCSV(filename, columns, rows) {
  const csv = [columns.map(safeCSV).join(','),...rows.map(r=>r.map(safeCSV).join(','))].join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
  const a = document.createElement('a');a.href=url;a.download=filename;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
}

export default function PhysicianPaymentsReport() {
  const [filters,setFilters] = useState(EMPTY);
  const [rows,setRows] = useState([]);
  const [batches,setBatches] = useState([]);
  const [busy,setBusy] = useState(false);
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState('');
  const [notice,setNotice] = useState('');
  const [truncated,setTruncated] = useState(false);
  const [loaded,setLoaded] = useState(false);
  const [ready,setReady] = useState(false);
  const [batchDetail,setBatchDetail] = useState(null);
  const batchRequest = useRef(0);
  const closeBatch = () => { ++batchRequest.current; setBatchDetail(null); };
  const openBatch = async b => {
    const run = ++batchRequest.current;
    setBatchDetail({batch:b,loading:true,students:[],error:''});
    try {
      const ids = [...new Set(b.links.map(link=>link.split('|')[0]))];
      const profiles = new Map(), services = new Map();
      for (const group of chunk(ids,10)) {
        const [users,records] = await Promise.all([
          getDocs(query(collection(db,'Users'),where(documentId(),'in',group))),
          getDocs(query(collection(db,'UserServices'),where(documentId(),'in',group)))
        ]);
        users.forEach(d=>profiles.set(d.id,d.data()));
        records.forEach(d=>services.set(d.id,d.data()));
      }
      const students = [...new Set(b.links)].map(link=>{
        const [uid,site] = link.split('|');
        const service = services.get(uid), profile = profiles.get(uid) || service?.profile || {};
        const matches = entries(service?.RotationData?.Rotations).filter(([,r])=>String(val(r.LocationCode))===site);
        const payment = service?.RotationData?.DoctorsPayment?.[site]?.PaymentDetails;
        return {link,uid,site,name:getName(profile)||uid,email:profile.email||'',studentId:profile.StudentUniqueId||'',dates:matches.map(([,r])=>dateStr(r.StartDate)).filter(Boolean).join(', '),amount:matches.length===1 && payment?.Amount!=null ? num(payment.Amount):null};
      });
      if(run===batchRequest.current) setBatchDetail({batch:b,loading:false,students,error:''});
    } catch(e) { if(run===batchRequest.current) setBatchDetail({batch:b,loading:false,students:[],error:e.message}); }
  };
  const [statusSaving,setStatusSaving] = useState({});
  const statusLocks = useRef(new Set());
  const updateRotationStatus = async (r,next) => {
    if (r.physicianPaymentStatus !== 'Due to Physician' || !ROTATION_STATUSES.includes(next) || next === r.rotationStatus || statusLocks.current.has(r.id)) return;
    if (!/^Rotation\d+$/.test(r.rotationKey)) { setError('Invalid rotation key. Refresh the report.'); return; }
    statusLocks.current.add(r.id);
    setStatusSaving(old=>({...old,[r.id]:true}));
    setError('');
    try {
      const ref = doc(db,'UserServices',r.uid);
      await runTransaction(db,async tx=>{
        const snap = await tx.get(ref);
        const data = snap.data();
        const current = data?.RotationData?.Rotations?.[r.rotationKey];
        if (!current || String(val(current.LocationCode)) !== r.site || dateValue(current.StartDate)?.getTime() !== dateValue(r.startDate)?.getTime() || String(val(current.RotationStatus)) !== r.rotationStatus) throw new Error('Rotation changed since loading. Refresh the report before editing.');
        tx.update(ref,{[`RotationData.Rotations.${r.rotationKey}.RotationStatus`]:{label:next,value:next}});
      });
      setRows(old=>old.map(row=>row.id===r.id?{...row,rotationStatus:next}:row));
      setNotice(`Rotation status updated for ${r.student}: ${next}`);
    } catch(e) { setError(`Unable to update rotation status: ${e.message}`); }
    finally { statusLocks.current.delete(r.id); setStatusSaving(old=>({...old,[r.id]:false})); }
  };
  const requestId = useRef(0);
  const change = (key,value) => setFilters(old=>({...old,[key]:value}));

  useEffect(()=>{
    let alive = true;
    (async()=>{
      try {
        const snap = await getDoc(doc(db,'SavedFilters',SAVED_ID));
        if (!alive || !snap.exists()) return;
        const saved = snap.data();
        const restored={...EMPTY,...(saved.filters || {})};
        if(['Included in payment batch','Paid to Physician'].includes(restored.physicianPaymentStatus)) restored.physicianPaymentStatus='';
        if(restored.physicianPaymentStatus==='Not recorded') restored.physicianPaymentStatus='Due to Physician';
        delete restored.selectedOnly;
        setFilters(restored);
      } catch(e) { if(alive) setNotice(`Saved filters could not be loaded: ${e.message}`); } finally { if(alive) setReady(true); }
    })();
    return ()=>{alive=false;};
  },[]);

  const saveFilters = async()=>{
    setSaving(true);setError('');
    try {
      await setDoc(doc(db,'SavedFilters',SAVED_ID),{
        filtertype:'physicianpaymentsreport',filterName:'Physician Payments Report',
        filters,updatedAt:serverTimestamp()
      },{merge:true});
      setNotice('Filters saved. They will be restored the next time you open this page.');
    } catch(e) {setError(`Unable to save filters: ${e.message}`);} finally {setSaving(false);}
  };

  const load = async()=>{
    const run = ++requestId.current;
    setError('');setNotice('');setLoaded(false);setTruncated(false);setBusy(true);setRows([]);setBatches([]);
    try {
      const rotationRange = periodRange(filters.rotationPeriod,filters.rotationFrom,filters.rotationTo);
      const dueRange = periodRange(filters.duePeriod,filters.dueFrom,filters.dueTo);
      // Both date filters refer to the SAME rotation StartDate.
      if (!rotationRange && !dueRange) throw new Error('Select a bounded Rotation Start Date or Payment Due period to prevent excessive Firestore reads.');
      const combined = intersect(rotationRange,dueRange);
      if (!combined) {setRows([]);setBatches([]);setLoaded(true);return;}
      const days = (combined[1]-combined[0])/86400000;
      if (days > MAX_DAYS) throw new Error(`Please select a period of ${MAX_DAYS} days or less to protect Firestore quota.`);
      const lower = Timestamp.fromDate(combined[0]);
      const upper = Timestamp.fromDate(combined[1]);
      const docsById = new Map();
      let hitCap = false;
      // Six narrowly bounded indexed queries, NOT an unbounded collection read.
      // Firestore may ask you to create a composite index for a specific query.
      for (let i=0;i<=5;i++) {
        const field = `RotationData.Rotations.Rotation${i}.StartDate`;
        const snap = await getDocs(query(collection(db,'UserServices'),
          where(field,'>=',lower),where(field,'<',upper),limit(MAX_PER_SLOT)));
        if (snap.size===MAX_PER_SLOT) hitCap=true;
        snap.forEach(d=>docsById.set(d.id,{id:d.id,...d.data()}));
      }
      if(run!==requestId.current) return;
      setTruncated(hitCap);
      const rotations = [];
      docsById.forEach((service,uid)=>{
        entries(service?.RotationData?.Rotations).forEach(([rotationKey,r])=>{
          if (!inRange(r.StartDate,combined)) return;
          const site = String(val(r.LocationCode));
          if (!site) return;
          rotations.push({uid,rotationKey,rotation:r,service,site});
        });
      });
      if(run!==requestId.current) return;
      if (!rotations.length) {setRows([]);setBatches([]);setLoaded(true);return;}
      const siteCodes = [...new Set(rotations.map(r=>r.site))];
      const siteMap = new Map();
      for (const codes of chunk(siteCodes,10)) {
        const s = await getDocs(query(collection(db,'Rotations'),where('location_code','in',codes)));
        s.forEach(d=>siteMap.set(d.data().location_code,{id:d.id,...d.data()}));
      }
      // Only the doctors referenced by matching rotation sites are fetched.
      const physicianIds = [...new Set([...siteMap.values()].map(r=>r.DoctorDetails?.id).filter(Boolean))];
      const physicianMap = new Map();
      for (const ids of chunk(physicianIds,10)) {
        const s = await getDocs(query(collection(db,'RotationDoctors'),where(documentId(),'in',ids)));
        s.forEach(d=>physicianMap.set(d.id,{id:d.id,...d.data()}));
      }
      // User profiles are joined by document ID; if your Users IDs differ from
      // UserServices IDs, change this lookup to your actual relationship.
      const userMap = new Map();
      for (const ids of chunk([...docsById.keys()],10)) {
        const s = await getDocs(query(collection(db,'Users'),where(documentId(),'in',ids)));
        s.forEach(d=>userMap.set(d.id,{id:d.id,...d.data()}));
      }
      // Canonical payment batches: each PaymentN.Amount is counted exactly once.
      const paymentBatches = [];
      physicianMap.forEach((physician,physicianId)=>{
        entries(physician?.DoctorInfo?.Payments).forEach(([paymentKey,p])=>{
          const list = p.List || {};
          const links = [];
          Object.entries(list).forEach(([uid,locations])=>{
            Object.keys(locations || {}).forEach(code=>links.push(`${uid}|${code}`));
          });
          paymentBatches.push({
            id:`${physicianId}|${paymentKey}`,physicianId,paymentKey,
            physician:physician.DoctorInfo?.representingName || physician.DoctorInfo?.doctorName || physician.DoctorInfo?.adminName || physicianId,
            amount:num(p.PaymentDetails?.Amount),paymentDate:p.PaymentDetails?.PaymentDate,
            method:String(val(p.PaymentDetails?.ModeOfPayment)),
            notes:p.PaymentDetails?.Notes || '',links,
            studentCount:new Set(links.map(x=>x.split('|')[0])).size
          });
        });
      });
      const result = rotations.map(x=>{
        const site = siteMap.get(x.site);
        const physicianId = site?.DoctorDetails?.id || '';
        const doctor = physicianMap.get(physicianId);
        const profile = userMap.get(x.uid) || x.service.profile || {};
        const matchingBatches = paymentBatches.filter(b=>b.physicianId===physicianId && b.links.includes(`${x.uid}|${x.site}`));
        const studentPayments = entries(x.rotation.RotationPayment).map(([,p])=>p);
        const studentPaid = studentPayments.reduce((sum,p)=>sum+(String(p.FeeType||'').toLowerCase()==='application fee'?0:num(p.Amount)),0);
        const rate = site?.PhysicianToBePaid;
        const direct = x.service?.RotationData?.DoctorsPayment?.[x.site]?.PaymentDetails;
        const sameSiteCount = entries(x.service?.RotationData?.Rotations).filter(([,r])=>String(val(r.LocationCode))===x.site).length;
        const actual = direct && sameSiteCount===1 ? direct : null;
        const recorded = actual && num(actual.Amount)>0;
        const collector = String(val(site?.rotationFeeCollectedBy)).trim().toLowerCase();
        const toSarthi = String(val(x.rotation.RotationFeesToSarthi)).trim().toLowerCase();
        const directCollection = ['physician','doctor'].includes(collector) || toSarthi==='no';
        const status = directCollection ? (recorded || matchingBatches.length ? 'Needs Verification' : 'Physician Collects Fee') : sameSiteCount>1 && (direct || matchingBatches.length) ? 'Needs Verification' : recorded || matchingBatches.some(b=>b.amount>0 && dateValue(b.paymentDate)) ? 'Paid to Physician' : matchingBatches.length ? 'Needs Verification' : (toSarthi==='yes' || collector==='usmle' || collector==='sarthi') && rate!=null ? 'Due to Physician' : 'Needs Verification';
        const coupons = [...new Set(studentPayments.map(p=>String(p.CouponCode||'').trim()).filter(Boolean))];
        const amounts = coupons.map(c=>{const m=c.match(/\$\s*([\d,]+(?:\.\d+)?)/);return m?Number(m[1].replace(/,/g,'')):null;});
        const discount = !coupons.length ? 0 : coupons.length===1 ? amounts[0] : null;
        return {
          id:`${x.uid}|${x.rotationKey}`,uid:x.uid,rotationKey:x.rotationKey,
          student:getName(profile) || x.uid,studentId:profile.StudentUniqueId || '',
          email:profile.email || '',site:x.site,siteTitle:site?.title || '',
          physicianId,physician:doctor?.DoctorInfo?.representingName || doctor?.DoctorInfo?.doctorName || site?.DoctorDetails?.representingEmail || '',
          startDate:x.rotation.StartDate,rotationStatus:String(val(x.rotation.RotationStatus)),
          paymentStatusRaw:String(val(x.rotation.RotationPaymentStatus)),
          paymentStatus:normalizeStatus(val(x.rotation.RotationPaymentStatus)),
          studentCharged:(site?.fee ?? site?.StudentToBeCharged)==null?null:num(site.fee ?? site.StudentToBeCharged),
          discount,coupons,actualPaid:recorded?num(actual.Amount):null, actualDate:actual?.PaymentDate,actualMethod:String(val(actual?.ModeOfPayment)),actualNotes:actual?.Notes||'',
          studentPaid,physicianRate:rate==null?null:num(rate),
          batchIds:matchingBatches.map(b=>b.id),
          physicianPaymentStatus:status,
          teamMember:'' // No confirmed Team Member Firestore path was supplied.
        };
      });
      if(run!==requestId.current) return;
      setRows(result);setBatches(paymentBatches);setLoaded(true);
      if(hitCap) setNotice('Result limit reached for at least one rotation slot. Narrow the date range: totals may be incomplete.');
    } catch(e) {
      if(run!==requestId.current) return;
      console.error('Physician payment report:',e);
      setError(e.code==='resource-exhausted'
        ? 'Firestore quota exceeded. Wait until quota is available or review billing and usage. No automatic retries are performed.'
        : e.message);
    } finally {if(run===requestId.current) setBusy(false);}
  };

  useEffect(()=>{
    if(!ready) return;
    ++requestId.current;
    setLoaded(false);setBusy(true);
    const timer=setTimeout(load,800);
    return ()=>{clearTimeout(timer);++requestId.current;};
  },[ready,filters.rotationPeriod,filters.rotationFrom,filters.rotationTo,filters.duePeriod,filters.dueFrom,filters.dueTo]);
  const filteredRows = useMemo(()=>rows.filter(r=>{
    const contains=(a,b)=>String(a||'').toLowerCase().includes(String(b||'').trim().toLowerCase());
    if (filters.physician && !contains(r.physician,filters.physician)) return false;
    if (filters.site && !contains(`${r.site} ${r.siteTitle}`,filters.site)) return false;
    if (filters.student && !contains(`${r.student} ${r.studentId} ${r.email}`,filters.student)) return false;
    if (filters.rotationStatus && !contains(r.rotationStatus,filters.rotationStatus)) return false;
    if (filters.studentPaymentStatus && r.paymentStatus!==filters.studentPaymentStatus) return false;
    if (filters.teamMember && !contains(r.teamMember,filters.teamMember)) return false;
    return true;
  }),[rows,filters]);
  const visibleBatchIds = useMemo(()=>new Set(filteredRows.flatMap(r=>r.batchIds)),[filteredRows]);
  const filteredBatches = useMemo(()=>batches.filter(b=>{
    if(!visibleBatchIds.has(b.id)) return false;
    if(filters.paymentMethod && b.method!==filters.paymentMethod) return false;
    if(filters.paymentDateFrom && (!dateValue(b.paymentDate) || iso(b.paymentDate)<filters.paymentDateFrom)) return false;
    if(filters.paymentDateTo && (!dateValue(b.paymentDate) || iso(b.paymentDate)>filters.paymentDateTo)) return false;
    return true;
  }),[batches,visibleBatchIds,filters]);
  const displayedRows = useMemo(()=>filteredRows.filter(r=>r.physicianPaymentStatus!=='Paid to Physician' && (!filters.physicianPaymentStatus || r.physicianPaymentStatus===filters.physicianPaymentStatus)),[filteredRows,filters.physicianPaymentStatus]);
  const stats = useMemo(()=>({
    payable:displayedRows.filter(r=>r.physicianPaymentStatus==='Due to Physician').reduce((s,r)=>s+num(r.physicianRate),0),
    studentCollected:displayedRows.reduce((s,r)=>s+r.studentPaid,0),
    paidBatches:filteredBatches.reduce((s,b)=>s+b.amount,0),
    unknownRates:displayedRows.filter(r=>r.physicianRate===null).length
  }),[displayedRows,filteredBatches]);
  const set = (key,label,options=null) => <TextField key={key} label={label} size="small" fullWidth select={!!options}
    value={filters[key]||''} onChange={e=>change(key,e.target.value)}>
    {options?.map(([v,l])=><MenuItem key={v} value={v}>{l}</MenuItem>)}
  </TextField>;
  const periodOptions=[['all','All (requires other bounded date filter)'],['today','Today'],['week','This Week'],['month','This Month'],['custom','Custom Range']];
  const field = (key,label,options=null) => <Grid item xs={12} sm={6} md={3}>{set(key,label,options)}</Grid>;
  const dateField = (key,label) => <Grid item xs={12} sm={6} md={3}><TextField size="small" fullWidth label={label} type="date"
    InputLabelProps={{shrink:true}} value={filters[key]||''} onChange={e=>change(key,e.target.value)}/></Grid>;
  const downloadRotations = ()=>exportCSV('Physician_Rotations_Report.csv',
    ['Student ID','Student Name','Email','Rotation','Location','Physician','Rotation Start / Due Date','Rotation Status','Student Payment Status','Student Fee','Discount','Coupon','Actual Physician Paid','Physician Payment Date','Physician Payment Mode','Physician Payment Notes','Student Paid (excl. application fee)','Physician Rate','Physician Payment Status','Linked Batch IDs'],
    displayedRows.map(r=>[r.studentId,r.student,r.email,r.rotationKey,r.site,r.physician,dateStr(r.startDate),r.rotationStatus,r.paymentStatusRaw,r.studentCharged??'',r.discount??'',r.coupons.join('; '),r.actualPaid??'',dateStr(r.actualDate),r.actualMethod,r.actualNotes,r.studentPaid,r.physicianRate??'',r.physicianPaymentStatus,r.batchIds.join('; ')]));
  const downloadBatches = ()=>exportCSV('Physician_Payment_Batches.csv',
    ['Physician','Payment ID','Payment Date','Amount','Payment Method','Students in Batch','Notes'],
    filteredBatches.map(b=>[b.physician,b.paymentKey,dateStr(b.paymentDate),b.amount,b.method,b.studentCount,b.notes]));

  return <Box sx={{p:2}}>
    <Typography variant="h5" sx={{mb:2}}>Physician Payments Report</Typography>
    <Paper sx={{p:2,mb:2}}>
      <Typography variant="subtitle1" sx={{mb:2}}>Filters</Typography>
      <Grid container spacing={2}>
        {field('rotationPeriod','Rotation Start Date',periodOptions)}
        {filters.rotationPeriod==='custom'&&<>{dateField('rotationFrom','Rotation From')}{dateField('rotationTo','Rotation To')}</>}
        {field('duePeriod','Payment Due to Physician (Rotation Start)',periodOptions.filter(x=>x[0]!=='today'))}
        {filters.duePeriod==='custom'&&<>{dateField('dueFrom','Due From')}{dateField('dueTo','Due To')}</>}
        {field('physician','Physician Name')}{field('site','Location Site / Code')}
        {field('student','Student Name / ID / Email')}{field('rotationStatus','Rotation Status',[['','All'],...[...new Set([...ROTATION_STATUSES,...rows.map(r=>r.rotationStatus).filter(Boolean),filters.rotationStatus].filter(Boolean))].map(v=>[v,v])])}
        {field('studentPaymentStatus','Student Payment Status',[['','All'],['Pending','Pending'],['Approved','Approved'],['Paid','Paid'],['On Hold','On Hold']])}
        {field('physicianPaymentStatus','Upper Table Payment Status',[['','All'],...['Due to Physician','Physician Collects Fee','Needs Verification'].map(v=>[v,v])])}
        {dateField('paymentDateFrom','Physician Payment Date From')}{dateField('paymentDateTo','Physician Payment Date To')}
        {field('paymentMethod','Physician Payment Method',[['','All'],...['Stripe','Zelle','Wire','Transfer','Cheque'].map(v=>[v,v])])}
        {field('teamMember','Team Member (unmapped)')}
      </Grid>
      <Box sx={{display:'flex',gap:1,flexWrap:'wrap',mt:2}}>
        <Button variant="contained" onClick={load} disabled={busy||!ready}>{busy?'Loading...':'Load / Refresh Report'}</Button>
        <Button variant="outlined" onClick={saveFilters} disabled={saving}>{saving?'Saving...':'Save Filters'}</Button>
        <Button variant="text" onClick={()=>setFilters(EMPTY)}>Reset Filters</Button>
      </Box>
    </Paper>
    {busy&&<CircularProgress size={24} sx={{mb:2}}/>}
    {!!error&&<Alert severity="error" sx={{mb:2}}>{error}</Alert>}
    {!!notice&&<Alert severity={truncated?'warning':'info'} sx={{mb:2}}>{notice}</Alert>}
    <Alert severity="info" sx={{mb:2}}>
      Actual payments are counted once per RotationDoctors PaymentN batch. A batch may cover several students, so the report does not invent individual allocations or subtract whole batch payments from each student. Outstanding balance cannot be determined exactly for a filtered subset when batches also include students outside it.
    </Alert>
    {loaded&&<>
      <Grid container spacing={2} sx={{mb:2}}>
        {[
          ['Matching Rotations',displayedRows.length],
          ['Due Physician Reference Rates',money(stats.payable)],
          ['Student Rotation Payments',money(stats.studentCollected)],
          ['Linked Physician Batch Payments',money(stats.paidBatches)]
        ].map(([label,value])=><Grid item xs={12} sm={6} md={3} key={label}><Paper sx={{p:2}}><Typography variant="caption">{label}</Typography><Typography variant="h6">{value}</Typography></Paper></Grid>)}
      </Grid>
      {stats.unknownRates>0&&<Alert severity="warning" sx={{mb:2}}>{stats.unknownRates} rotations have no matching PhysicianToBePaid rate; totals exclude their unknown rates.</Alert>}
      <Box sx={{display:'flex',justifyContent:'space-between',alignItems:'center',mb:1,gap:1}}>
        <Typography variant="h6">Student Rotations</Typography><Button onClick={()=>downloadRotations()} variant="outlined">Export Rotations CSV</Button>
      </Box>
      <Box sx={{display:'flex',gap:1,flexWrap:'wrap',mb:2}}>
        {Object.keys(paymentColors).filter(status=>status!=='Paid to Physician').map(status=><Chip key={status} label={status} size="small" sx={{bgcolor:paymentColors[status].tag,color:paymentColors[status].text,fontWeight:600}}/>)}
      </Box>
      <TableContainer component={Paper} sx={{mb:3,maxHeight:520}}><Table stickyHeader size="small">
        <TableHead><TableRow>{['Student','Location','Physician Payment','Physician','Rotation Start / Due','Rotation Status','Student Payment Status','Student Fee','Discount','Student Paid','Physician Rate','Actual Physician Paid','Payment Details','Linked Batches'].map(t=><TableCell key={t}>{t}</TableCell>)}</TableRow></TableHead>
        <TableBody>{displayedRows.map(r=><TableRow key={r.id} hover sx={{backgroundColor:paymentColors[r.physicianPaymentStatus]?.row, '&:hover':{backgroundColor:paymentColors[r.physicianPaymentStatus]?.hover}, '& td:first-of-type':{borderLeft:`4px solid ${paymentColors[r.physicianPaymentStatus]?.tag || '#9e9e9e'}`}}}>
          <TableCell>{r.student}<br></br>({r.email ? <a href={`/admin/userdetails/${encodeURIComponent(r.uid)}`} target="_blank" rel="noopener noreferrer">{r.email}</a> : '—'})<Typography variant="caption" display="block">{r.studentId}</Typography></TableCell>
          <TableCell>{r.site}</TableCell>
          <TableCell><Chip size="small" label={r.physicianPaymentStatus} sx={{bgcolor:paymentColors[r.physicianPaymentStatus]?.tag,color:paymentColors[r.physicianPaymentStatus]?.text,fontWeight:600}}/></TableCell>
          <TableCell>{r.physician}</TableCell>
          <TableCell>{dateStr(r.startDate)}</TableCell><TableCell>{r.physicianPaymentStatus==='Due to Physician' ? <TextField select size="small" fullWidth value={r.rotationStatus || ''} disabled={busy || !!statusSaving[r.id]} onChange={e=>updateRotationStatus(r,e.target.value)} sx={{minWidth:220}} SelectProps={{displayEmpty:true}}>
            <MenuItem value="" disabled>Select rotation status</MenuItem>
            {r.rotationStatus && !ROTATION_STATUSES.includes(r.rotationStatus) && <MenuItem value={r.rotationStatus} disabled>{r.rotationStatus}</MenuItem>}
            {ROTATION_STATUSES.map(status=><MenuItem key={status} value={status}>{status}</MenuItem>)}
          </TextField> : r.rotationStatus}{statusSaving[r.id] && <Typography variant="caption">Saving...</Typography>}</TableCell>
          <TableCell><Chip size="small" label={r.paymentStatusRaw||'Not specified'}/></TableCell>
          <TableCell>{r.studentCharged===null?'Unknown':money(r.studentCharged)}</TableCell><TableCell>{r.discount===null?'Verify coupon':money(r.discount)}<Typography variant='caption' display='block'>{r.coupons.join('; ')}</Typography></TableCell><TableCell>{money(r.studentPaid)}</TableCell><TableCell>{r.physicianRate===null?'Unknown':money(r.physicianRate)}</TableCell>
          <TableCell>{r.actualPaid===null?'—':money(r.actualPaid)}</TableCell><TableCell>{dateStr(r.actualDate)} {r.actualMethod}<Typography variant='caption' display='block'>{r.actualNotes}</Typography></TableCell><TableCell>{r.batchIds.map(x=>x.split('|').pop()).join(', ')||'—'}</TableCell>
        </TableRow>)}{!displayedRows.length&&<TableRow><TableCell colSpan={14}>No matching rotations.</TableCell></TableRow>}</TableBody>
      </Table></TableContainer>
      <Box sx={{display:'flex',justifyContent:'space-between',alignItems:'center',mb:1,gap:1}}>
        <Typography variant="h6">Physician Payment Batches</Typography><Button onClick={downloadBatches} variant="outlined">Export Payments CSV</Button>
      </Box>
      <TableContainer component={Paper}><Table size="small"><TableHead><TableRow>
        {['Physician','Payment ID','Payment Date','Amount','Method','Students in Batch','Notes'].map(x=><TableCell key={x}>{x}</TableCell>)}
      </TableRow></TableHead><TableBody>{filteredBatches.map(b=><TableRow key={b.id}>
        <TableCell>{b.physician}</TableCell><TableCell><Button size="small" onClick={()=>openBatch(b)} sx={{textTransform:'none',textDecoration:'underline'}}>{b.paymentKey}</Button></TableCell><TableCell>{dateStr(b.paymentDate)}</TableCell>
        <TableCell>{money(b.amount)}</TableCell><TableCell>{b.method}</TableCell><TableCell>{b.studentCount}</TableCell><TableCell>{b.notes}</TableCell>
      </TableRow>)}{!filteredBatches.length&&<TableRow><TableCell colSpan={7}>No linked payment batches.</TableCell></TableRow>}</TableBody></Table></TableContainer>
    </>}
    <Dialog open={!!batchDetail} onClose={closeBatch} fullWidth maxWidth="lg">
      <DialogTitle>{batchDetail?.batch.physician} — {batchDetail?.batch.paymentKey}</DialogTitle>
      <DialogContent dividers>
        {batchDetail && <>
          <Typography sx={{mb:2}}>Batch amount: {money(batchDetail.batch.amount)} | {dateStr(batchDetail.batch.paymentDate)} | {batchDetail.batch.method}</Typography>
          {batchDetail.loading && <CircularProgress size={24}/>}
          {!!batchDetail.error && <Alert severity="error">{batchDetail.error}</Alert>}
          {!batchDetail.loading && !batchDetail.error && <>
            <Alert severity="info" sx={{mb:2}}>All student/location links in this batch are shown, including rotations outside the selected report dates. Individual recorded amounts are for reference and are not allocations of this batch.</Alert>
            <TableContainer><Table size="small"><TableHead><TableRow>{['Student','Email','Student ID','Rotation Code','Rotation Start Date','Recorded Physician Payment'].map(t=><TableCell key={t}>{t}</TableCell>)}</TableRow></TableHead><TableBody>
              {batchDetail.students.map(r=><TableRow key={r.link} sx={{bgcolor:'#e8f5e9'}}><TableCell>{r.name}</TableCell><TableCell>{r.email ? <a href={`/admin/userdetails/${encodeURIComponent(r.uid)}`} target="_blank" rel="noopener noreferrer">{r.email}</a> : '—'}</TableCell><TableCell>{r.studentId||'—'}</TableCell><TableCell>{r.site}</TableCell><TableCell>{r.dates||'—'}</TableCell><TableCell>{r.amount===null?'Not established':money(r.amount)}</TableCell></TableRow>)}
              {!batchDetail.students.length && <TableRow><TableCell colSpan={6}>No student links recorded in this batch.</TableCell></TableRow>}
            </TableBody></Table></TableContainer>
          </>}
        </>}
      </DialogContent><DialogActions><Button onClick={closeBatch}>Close</Button></DialogActions>
    </Dialog>
  </Box>;
}
