import { scheduleWeekdays, monthlyEasternExample } from "../weekly-schedule";
import {
  formatScheduleTime,
  savedHostTimezone,
} from "../host-schedule-display";
import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { DateRangeCalendar } from "./DateRangeCalendar";
import { fitsAvailabilityPreview } from "../host-availability-preview";
import { compileScheduleBlocks } from "../schedule-blocks";
import { zones, dateInZone } from "../shared/utils";
const newBlock = () => ({
  dateMode: "range",
  weekdays: [1, 2, 3, 4, 5, 6, 7],
  dates: [""],
  from: "",
  to: "",
  ranges: [{ start: "09:00", end: "11:30" }],
});
export function HostScheduleOptions({
  uid,
  name,
  timezone,
  duration,
  value,
  onDraftChange,
  availability,
}) {
  const [blocks, setBlocks] = useState(() => [newBlock()]);
  const [zone, setZone] = useState(
    () => timezone || savedHostTimezone(uid, {}, value, "UTC"),
  );
  const today = dateInZone(Date.now(), zone);
  const [lastCalendarMonth, setLastCalendarMonth] = useState(() =>
    today.slice(0, 7),
  );
  const [removed, setRemoved] = useState([]);
  const [showAll, setShowAll] = useState(false);
  const [patternMonth, setPatternMonth] = useState(
    `${new Date().getFullYear()}-12`,
  );
  const [availabilityDecision, setAvailabilityDecision] = useState(null);
  const [confirmAvailability, setConfirmAvailability] = useState(false);
  let outside = [];
  let candidateKey = "";
  const update = (index, patch) =>
    setBlocks((old) =>
      old.map((b, i) => (i === index ? { ...b, ...patch } : b)),
    );
  let slots = [],
    replaceDates = [],
    error = "",
    excluded = 0;
  const dirty = blocks.some((b) =>
    b.dateMode === "range" ? b.from || b.to : b.dates.some(Boolean),
  );
  try {
    const compiled = compileScheduleBlocks(blocks, uid, zone, duration, today);
    replaceDates = compiled.replaceDates;
    slots = compiled.slots.filter(
      (s) => !removed.includes(`${s.date}|${s.time}`),
    );
    if (availability) {
      const before = slots.length;
      outside = slots.filter(
        (s) => !fitsAvailabilityPreview(s, availability, duration),
      );
      candidateKey = JSON.stringify({ slots, duration, availability });
      const includeOutside =
        availabilityDecision?.key === candidateKey &&
        availabilityDecision.include;
      slots = slots.flatMap((s) => {
        if (fitsAvailabilityPreview(s, availability, duration)) return [s];
        return includeOutside ? [{ ...s, availabilityOverride: true }] : [];
      });
      excluded = before - slots.length;
    }
    if (dirty && !slots.length)
      error = "No appointments fit the selected times and host availability.";
  } catch (problem) {
    error = problem.message;
  }
  const needsDecision =
    outside.length > 0 && availabilityDecision?.key !== candidateKey;
  useEffect(() => {
    if (!needsDecision || !candidateKey) {
      setConfirmAvailability(false);
      return;
    }
    const timer = setTimeout(() => setConfirmAvailability(true), 700);
    return () => clearTimeout(timer);
  }, [candidateKey, needsDecision]);
  const key = JSON.stringify({
    hostUid: uid,
    timezone: zone,
    slots,
    replaceDates,
    error: needsDecision
      ? "Confirm whether to include times outside availability."
      : dirty
        ? error
        : "",
    dirty: !!dirty,
  });
  useEffect(() => {
    onDraftChange?.(uid, JSON.parse(key));
  }, [uid, key, onDraftChange]);
  const days = [...new Set(slots.map((s) => s.date))].sort();
  return (
    <fieldset className="host-schedule-card">
      <legend>{name}</legend>
      {confirmAvailability &&
        needsDecision &&
        createPortal(
          <div
            className="availability-confirm-overlay"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
          >
            <section
              className="availability-confirm-dialog"
              role="alertdialog"
              aria-modal="true"
              aria-labelledby={`availability-title-${uid}`}
            >
              <h2 id={`availability-title-${uid}`}>
                Add times outside availability?
              </h2>
              <p>
                {outside.length} selected appointments for {name} fall outside
                saved Availability. Add them as exceptions for this event?
              </p>
              <p className="small-text">
                Calendar conflicts and existing bookings will still be checked.
              </p>
              <div className="short-link-actions">
                <button
                  type="button"
                  className="primary"
                  autoFocus
                  onClick={() => {
                    setAvailabilityDecision({
                      key: candidateKey,
                      include: true,
                    });
                    setConfirmAvailability(false);
                  }}
                >
                  Yes, add these slots
                </button>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    setAvailabilityDecision({
                      key: candidateKey,
                      include: false,
                    });
                    setConfirmAvailability(false);
                  }}
                >
                  Cancel — use available times
                </button>
              </div>
            </section>
          </div>,
          document.body,
        )}
      <p>
        {duration} minute appointments ·{" "}
        {value.filter((s) => s.hostUid === uid).length} saved choices
      </p>
      <p>
        Each block has its own times and dates. Later blocks replace earlier
        blocks on matching dates, including previously saved times for those
        dates.
      </p>
      <label>
        Host schedule time zone
        <select value={zone} onChange={(e) => setZone(e.target.value)}>
          {[...new Set([zone, ...zones])].map((z) => (
            <option key={z}>{z}</option>
          ))}
        </select>
      </label>
      <details className="host-schedule-section">
        <summary>Quick monthly weekly schedule</summary>
        <label>
          Schedule month
          <input
            type="month"
            min={today.slice(0, 7)}
            value={patternMonth}
            onChange={(e) => setPatternMonth(e.target.value)}
          />
        </label>
        <p>Mon/Tue: 10 AM–2 PM · Fri: 6–9 PM · Sat/Sun: 10 AM–6 PM.</p>
        <p className="small-text">
          Adds three editable blocks for the selected month and sets this host’s
          schedule timezone to America/New_York (Eastern Time).
        </p>
        <button
          type="button"
          className="secondary"
          disabled={
            !/^\d{4}-(0[1-9]|1[0-2])$/.test(patternMonth) ||
            patternMonth < today.slice(0, 7)
          }
          onClick={() => {
            setZone("America/New_York");
            setBlocks((old) => [
              ...old,
              ...monthlyEasternExample(patternMonth).map((block) => ({
                ...block,
                from:
                  block.from < dateInZone(Date.now(), "America/New_York")
                    ? dateInZone(Date.now(), "America/New_York")
                    : block.from,
              })),
            ]);
          }}
        >
          Add this monthly pattern
        </button>
      </details>
      {blocks.map((block, index) => (
        <fieldset key={index} className="host-schedule-section">
          <legend>
            Schedule block {index + 1}
            {index > 0 ? " · Overrides matching dates above" : ""}
          </legend>
          <h4>1. Choose time ranges</h4>
          {block.ranges.map((range, ri) => (
            <div key={ri} className="form-row">
              {[
                ["start", "Starts"],
                ["end", "Ends"],
              ].map(([field, label]) => (
                <label key={field}>
                  {label}
                  <input
                    type="time"
                    aria-label={`Block ${index + 1} time range ${ri + 1} ${label}`}
                    value={range[field]}
                    onChange={(e) =>
                      update(index, {
                        ranges: block.ranges.map((r, i) =>
                          i === ri ? { ...r, [field]: e.target.value } : r,
                        ),
                      })
                    }
                  />
                </label>
              ))}
              <button
                type="button"
                className="secondary"
                onClick={() =>
                  update(index, {
                    ranges: block.ranges.filter((_, i) => i !== ri),
                  })
                }
              >
                Remove time range
              </button>
            </div>
          ))}
          <button
            type="button"
            className="secondary"
            onClick={() =>
              update(index, {
                ranges: [...block.ranges, { start: "20:30", end: "00:00" }],
              })
            }
          >
            Add time range
          </button>
          <p className="small-text">
            12:00 AM as the end time means midnight at the end of the day.
          </p>
          <h4>2. Apply these times to dates</h4>
          <label>
            Date selection
            <select
              value={block.dateMode}
              onChange={(e) => update(index, { dateMode: e.target.value })}
            >
              <option value="range">Date range</option>
              <option value="multiple">Multiple dates</option>
              <option value="single">Single date</option>
            </select>
          </label>
          {block.dateMode === "range" && (
            <fieldset className="weekday-selection">
              <legend>Repeat only on these weekdays</legend>
              <div className="weekday-options">
                {scheduleWeekdays.map(([day, label]) => (
                  <label key={day} className="weekday-choice">
                    <input
                      type="checkbox"
                      checked={(
                        block.weekdays || [1, 2, 3, 4, 5, 6, 7]
                      ).includes(day)}
                      onChange={(e) =>
                        update(index, {
                          weekdays: e.target.checked
                            ? [...(block.weekdays || []), day]
                            : (block.weekdays || [1, 2, 3, 4, 5, 6, 7]).filter(
                                (d) => d !== day,
                              ),
                        })
                      }
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
              <div className="short-link-actions">
                <button
                  type="button"
                  className="text-button"
                  onClick={() => update(index, { weekdays: [1, 2, 3, 4, 5] })}
                >
                  Weekdays
                </button>
                <button
                  type="button"
                  className="text-button"
                  onClick={() => update(index, { weekdays: [6, 7] })}
                >
                  Weekends
                </button>
                <button
                  type="button"
                  className="text-button"
                  onClick={() =>
                    update(index, { weekdays: [1, 2, 3, 4, 5, 6, 7] })
                  }
                >
                  Every day
                </button>
              </div>
            </fieldset>
          )}
          {block.dateMode === "range" ? (
            <div className="range-editor-row">
              <DateRangeCalendar
                label={`${name} block ${index + 1}`}
                minDate={today}
                initialMonth={block.calendarMonth}
                onMonthChange={setLastCalendarMonth}
                from={block.from}
                to={block.to}
                onChange={(from, to) => {
                  setLastCalendarMonth((to || from).slice(0, 7));
                  update(index, { from, to });
                }}
              />
              <div className="range-editor-fields">
                {[
                  ["from", "From date"],
                  ["to", "Through date"],
                ].map(([field, label]) => (
                  <label key={field}>
                    {label}
                    <input
                      type="date"
                      min={today}
                      value={block[field]}
                      onChange={(e) =>
                        update(index, { [field]: e.target.value })
                      }
                    />
                  </label>
                ))}
              </div>
            </div>
          ) : (
            <>
              {(block.dateMode === "single"
                ? block.dates.slice(0, 1)
                : block.dates
              ).map((date, di) => (
                <div className="schedule-input-row" key={di}>
                  <label>
                    Date {di + 1}
                    <input
                      type="date"
                      min={today}
                      value={date}
                      onChange={(e) =>
                        update(index, {
                          dates: block.dates.map((d, i) =>
                            i === di ? e.target.value : d,
                          ),
                        })
                      }
                    />
                  </label>
                  {block.dateMode === "multiple" && (
                    <button
                      type="button"
                      className="secondary"
                      onClick={() =>
                        update(index, {
                          dates: block.dates.filter((_, i) => i !== di),
                        })
                      }
                    >
                      Remove date
                    </button>
                  )}
                </div>
              ))}
              {block.dateMode === "multiple" && (
                <button
                  type="button"
                  className="secondary"
                  onClick={() => update(index, { dates: [...block.dates, ""] })}
                >
                  Add date
                </button>
              )}
            </>
          )}
          <button
            type="button"
            className="text-button"
            onClick={() =>
              setBlocks((old) => old.filter((_, i) => i !== index))
            }
          >
            Remove schedule block {index + 1}
          </button>
        </fieldset>
      ))}
      <button
        type="button"
        className="secondary"
        onClick={() =>
          setBlocks((old) => [
            ...old,
            {
              ...newBlock(),
              calendarMonth:
                lastCalendarMonth < today.slice(0, 7)
                  ? today.slice(0, 7)
                  : lastCalendarMonth,
            },
          ])
        }
      >
        Add schedule block
      </button>
      <section className="host-schedule-preview">
        <h4>
          Preview · {slots.length} appointments on {days.length} dates
        </h4>
        {error && <p role="status">{error}</p>}
        {(showAll ? days : days.slice(0, 8)).map((date) => (
          <div key={date} className="host-schedule-preview-day">
            <strong>{date}</strong>
            <button
              type="button"
              className="text-button"
              onClick={() =>
                setRemoved((old) => [
                  ...old,
                  ...slots
                    .filter((s) => s.date === date)
                    .map((s) => `${s.date}|${s.time}`),
                ])
              }
            >
              Remove all slots for this date
            </button>
            <div>
              {slots
                .filter((s) => s.date === date)
                .map((s) => (
                  <button
                    type="button"
                    key={s.time}
                    className="schedule-slot-remove"
                    onClick={() =>
                      setRemoved((old) => [...old, `${s.date}|${s.time}`])
                    }
                  >
                    {formatScheduleTime(s.time)} ×
                  </button>
                ))}
            </div>
          </div>
        ))}
        {days.length > 8 && (
          <button
            type="button"
            className="secondary"
            onClick={() => setShowAll(!showAll)}
          >
            {showAll ? "Show less" : `Show ${days.length - 8} more dates`}
          </button>
        )}
      </section>
      {!!removed.length && (
        <button
          type="button"
          className="secondary"
          onClick={() => setRemoved([])}
        >
          Restore removed preview times
        </button>
      )}
      {availabilityDecision?.key === candidateKey &&
        availabilityDecision.include &&
        outside.length > 0 && (
          <p role="status">
            {outside.length} appointments will be added as availability
            exceptions.
          </p>
        )}
      {availability && (
        <p role="status">
          {excluded} appointments outside this host’s Availability were
          automatically excluded.
        </p>
      )}
    </fieldset>
  );
}
