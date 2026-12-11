import {
  doc,
  getDoc,
  collection,
  query,
  where,
  getDocs,
  onSnapshot,
} from "firebase/firestore";
import { db } from "./firebase";
import { publishedSlots } from "./published-slots";
import { filterBookedSlots } from "./booked-slot-filter";
export async function loadPublishedSlots(event, ignoreBookingId) {
  let source = event;
  try {
    const snapshot = await getDoc(doc(db, "scheduler_public_events", event.id));
    if (snapshot.exists())
      source = { ...event, ...snapshot.data(), id: event.id };
  } catch {
    // The previously loaded sanitized event is sufficient to expand published choices.
  }
  const base = publishedSlots(source);
  const ids = [...new Set(base.slots.map((slot) => slot.hostUid))];
  const queries = [];
  for (let i = 0; i < ids.length; i += 30)
    queries.push(
      query(
        collection(db, "scheduler_public_busy"),
        where("hostUid", "in", ids.slice(i, i + 30)),
      ),
    );
  const rows = (snapshot) =>
    snapshot.docs
      .filter((doc) => doc.id !== ignoreBookingId)
      .map((doc) => doc.data());
  const snapshots = await Promise.all(queries.map((q) => getDocs(q)));
  const groups = snapshots.map(rows);
  const result = () => ({
    ...base,
    slots: filterBookedSlots(
      publishedSlots(source).slots,
      groups.flat(),
      source,
    ),
  });
  return {
    ...result(),
    subscribe(onChange, onError) {
      const unsubscribes = queries.map((q, index) =>
        onSnapshot(
          q,
          (snapshot) => {
            groups[index] = rows(snapshot);
            onChange(result());
          },
          onError,
        ),
      );
      return () => unsubscribes.forEach((unsubscribe) => unsubscribe());
    },
  };
}
