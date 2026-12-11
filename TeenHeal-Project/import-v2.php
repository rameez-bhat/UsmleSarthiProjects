<?php
if (!defined('WP_CLI') || !WP_CLI) exit;
require_once ABSPATH.'wp-admin/includes/file.php';
require_once ABSPATH.'wp-admin/includes/media.php';
require_once ABSPATH.'wp-admin/includes/image.php';
$base='https://www.teenheal.org/';
$pages=th_pages(); $report=[]; $ids=[]; $failed=false;
function th_local_fetch($url,$file){
 if(!preg_match('~^https?://~i',$url)) return false;
 $cmd='curl --fail --silent --show-error --location --max-redirs 5 --proto =http,https --proto-redir =http,https --compressed --connect-timeout 20 --max-time 90 --max-filesize 50000000 -A '.escapeshellarg('Mozilla/5.0').' -o '.escapeshellarg($file).' '.escapeshellarg($url);
 exec($cmd,$out,$status); return $status===0 && filesize($file)>0;
}
function th_local_media($url,$alt,$parent){
 $existing=get_posts(['post_type'=>'attachment','post_status'=>'inherit','meta_key'=>'_teenheal_original_url','meta_value'=>$url,'fields'=>'ids','numberposts'=>1]);
 if($existing && wp_get_attachment_url($existing[0])) return wp_get_attachment_url($existing[0]);
 $tmp=wp_tempnam('teenheal');
 if(!$tmp || !th_local_fetch($url,$tmp)){if($tmp) @unlink($tmp);return false;}
 $name=sanitize_file_name(basename(rawurldecode(parse_url($url,PHP_URL_PATH)?:'')));
 if(!preg_match('/\.(jpg|jpeg|png|gif|webp|avif|pdf)$/i',$name)){
  $mime=wp_get_image_mime($tmp); $ext=['image/jpeg'=>'jpg','image/png'=>'png','image/gif'=>'gif','image/webp'=>'webp','image/avif'=>'avif'][$mime]??null;
  if(!$ext){@unlink($tmp);return false;} $name='teenheal-'.substr(md5($url),0,12).'.'.$ext;
 }
 $id=media_handle_sideload(['name'=>$name,'tmp_name'=>$tmp],$parent);
 if(is_wp_error($id)){@unlink($tmp);return false;}
 update_post_meta($id,'_teenheal_original_url',$url); update_post_meta($id,'_wp_attachment_image_alt',$alt);
 return wp_get_attachment_url($id);
}
foreach($pages as $slug=>$title){
 WP_CLI::log('Importing '.$title);
 $url=$base.($slug==='index'?'':$slug.'.html');
 $dir=__DIR__.'/source-pages'; if(!is_dir($dir)) mkdir($dir,0755,true);
 $file=$dir.'/'.$slug.'.html';
 if(!is_file($file)||!filesize($file)){if(!th_local_fetch($url,$file)){@unlink($file);$report[$slug]=['error'=>'Download failed: '.$url];$failed=true;continue;}}
 $dom=new DOMDocument(); $old=libxml_use_internal_errors(true); $dom->loadHTML('<?xml encoding="UTF-8">'.file_get_contents($file),LIBXML_NONET);libxml_clear_errors();libxml_use_internal_errors($old);
 $xp=new DOMXPath($dom);$root=$xp->query('//*[@id="wsite-content"]')->item(0);
 if(!$root || (!trim($root->textContent)&&!$xp->query('.//img',$root)->length)){$report[$slug]=['error'=>'Missing or empty content container; inspect '.$file];$failed=true;continue;}
 $warnings=[];
 // Restore banners outside the main content and event background photographs.
 foreach(iterator_to_array($xp->query('//img')) as $im){
  $inside=false; for($n=$im;$n;$n=$n->parentNode){if($n===$root){$inside=true;break;}}
  if(!$inside && strpos($im->getAttribute('src'),'/uploads/')!==false){$b=$dom->createElement('div');$b->setAttribute('class','th-banner');$b->appendChild($im->cloneNode(true));$root->insertBefore($b,$root->firstChild);}
 }
 foreach($xp->query('.//*[@style]',$root) as $el){if(preg_match('~background-image:\s*url\(["\']?([^"\')]+)~i',$el->getAttribute('style'),$m)){ $im=$dom->createElement('img');$im->setAttribute('src',$m[1]);$im->setAttribute('alt','TeenHeal event photograph');$b=$dom->createElement('div');$b->setAttribute('class','th-event-photo');$b->appendChild($im);$el->insertBefore($b,$el->firstChild);}}
 foreach(iterator_to_array($xp->query('.//*[@data-cfemail]',$root)) as $el){$hex=$el->getAttribute('data-cfemail');$raw=@hex2bin($hex);if($raw && strlen($raw)>1){$email='';for($i=1;$i<strlen($raw);$i++)$email.=chr(ord($raw[$i])^ord($raw[0]));if(is_email($email)){$el->textContent=$email;if($el->nodeName==='a')$el->setAttribute('href','mailto:'.$email);}}}
 $page=get_page_by_path($slug); $parent=$page?$page->ID:0;
 foreach(iterator_to_array($xp->query('.//script|.//style|.//form|.//iframe|.//noscript',$root)) as $n){if(in_array($n->nodeName,['form','iframe']))$warnings[]='Review removed '.$n->nodeName.' on '.$url;$n->parentNode->removeChild($n);}
 foreach($xp->query('.//img',$root) as $img){
  $src=$img->getAttribute('data-src')?:$img->getAttribute('src');if(!$src)continue;
  $src=WP_Http::make_absolute_url($src,$url);$local=th_local_media($src,$img->getAttribute('alt'),$parent);
  if(!$local)$warnings[]='Image failed: '.$src;
  $img->setAttribute('src',$local?:$src);foreach(['srcset','data-src','data-srcset','style'] as $a)$img->removeAttribute($a);$img->setAttribute('loading','lazy'); if($img->parentNode->getAttribute('class')==='th-banner'){$img->setAttribute('loading','eager');$img->setAttribute('fetchpriority','high');}
 }
 foreach($xp->query('.//a[@href]',$root) as $a){$href=$a->getAttribute('href');if(preg_match('~^(#|mailto:|tel:)~i',$href))continue;$href=WP_Http::make_absolute_url($href,$url);$host=parse_url($href,PHP_URL_HOST);$path=trim(parse_url($href,PHP_URL_PATH)??'','/');$target=preg_replace('/\.html$/i','',$path)?:'index';if(in_array($host,['teenheal.org','www.teenheal.org'])&&isset($pages[$target])){$href=home_url($target==='index'?'/':'/'.$target.'/');}elseif(preg_match('/\.(pdf|jpg|jpeg|png|gif|webp)$/i',$path)&&in_array($host,['teenheal.org','www.teenheal.org'])){$local=th_local_media($href,'',$parent);if($local)$href=$local;else $warnings[]='Linked media failed: '.$href;}$a->setAttribute('href',$href);}
 foreach($xp->query('.//*[@style]',$root) as $n)$n->removeAttribute('style');
 $html='';foreach($root->childNodes as $n)$html.=$dom->saveHTML($n);$html=wp_kses_post($html);if($slug==='contact')$html.='<section class="th-contact-extra"><h2>Get in touch</h2>[teenheal_contact]<p><a href="https://www.google.com/maps?q=33.4354218,-112.0515686" target="_blank" rel="noopener">View location on Google Maps</a></p></section>';
 $data=['post_type'=>'page','post_status'=>'publish','post_title'=>$slug==='index'?'Welcome to Teen Heal!':$title,'post_name'=>$slug,'post_content'=>$html];if($parent)$data['ID']=$parent;
 $id=wp_insert_post(wp_slash($data),true);if(is_wp_error($id)){$report[$slug]=['error'=>$id->get_error_message()];$failed=true;continue;}
 update_post_meta($id,'_teenheal_source',$url);update_post_meta($id,'_teenheal_media_failures',$warnings);$ids[$slug]=$id;$report[$slug]=['id'=>$id,'warnings'=>$warnings];if($warnings)$failed=true;
 if($slug==='index'){update_option('show_on_front','page');update_option('page_on_front',$id);}
 WP_CLI::log('Published '.$title.'; warnings: '.count($warnings));
}
file_put_contents(__DIR__.'/migration-report.json',wp_json_encode($report,JSON_PRETTY_PRINT|JSON_UNESCAPED_SLASHES));
if($failed) WP_CLI::warning('Migration needs review. See migration-report.json.');
else WP_CLI::success('All eight pages imported without reported warnings.');
if(count($ids)!==count($pages)) WP_CLI::halt(1);
