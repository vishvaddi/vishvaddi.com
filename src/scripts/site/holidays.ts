export const AU_STATES = ['NSW', 'VIC', 'QLD', 'SA', 'WA', 'TAS', 'ACT', 'NT'] as const
export type AuState = (typeof AU_STATES)[number]
export const HOLIDAY_YEARS = [2026, 2027, 2028] as const

// Statewide full days, checked 24/12/26. NSW, QLD, SA, WA and ACT: state government
// calendars. VIC: publicholidays.com.au. TAS and NT: worked out from each Act.
// Not yet official: NSW 2028, VIC 2028 and Victoria's AFL eve in 2027. Left out until
// set: Victoria's AFL eve and WA's Show Day in 2028.
const DATA: Record<AuState, [string, string][]> = {
  NSW: [
    ["2026-01-01", "New Year's Day"], ["2026-01-26", "Australia Day"], ["2026-04-03", "Good Friday"], ["2026-04-04", "Easter Saturday"], ["2026-04-05", "Easter Sunday"], ["2026-04-06", "Easter Monday"], ["2026-04-25", "Anzac Day"], ["2026-04-27", "Anzac Day additional"], ["2026-06-08", "King's Birthday"], ["2026-10-05", "Labour Day"], ["2026-12-25", "Christmas Day"], ["2026-12-26", "Boxing Day"], ["2026-12-28", "Boxing Day additional"],
    ["2027-01-01", "New Year's Day"], ["2027-01-26", "Australia Day"], ["2027-03-26", "Good Friday"], ["2027-03-27", "Easter Saturday"], ["2027-03-28", "Easter Sunday"], ["2027-03-29", "Easter Monday"], ["2027-04-25", "Anzac Day"], ["2027-04-26", "Anzac Day additional"], ["2027-06-14", "King's Birthday"], ["2027-10-04", "Labour Day"], ["2027-12-25", "Christmas Day"], ["2027-12-26", "Boxing Day"], ["2027-12-27", "Christmas Day additional"], ["2027-12-28", "Boxing Day additional"],
    ["2028-01-01", "New Year's Day"], ["2028-01-03", "New Year's Day additional"], ["2028-01-26", "Australia Day"], ["2028-04-14", "Good Friday"], ["2028-04-15", "Easter Saturday"], ["2028-04-16", "Easter Sunday"], ["2028-04-17", "Easter Monday"], ["2028-04-25", "Anzac Day"], ["2028-06-12", "King's Birthday"], ["2028-10-02", "Labour Day"], ["2028-12-25", "Christmas Day"], ["2028-12-26", "Boxing Day"],
  ],
  VIC: [
    ["2026-01-01", "New Year's Day"], ["2026-01-26", "Australia Day"], ["2026-03-09", "Labour Day"], ["2026-04-03", "Good Friday"], ["2026-04-04", "Easter Saturday"], ["2026-04-05", "Easter Sunday"], ["2026-04-06", "Easter Monday"], ["2026-04-25", "Anzac Day"], ["2026-06-08", "King's Birthday"], ["2026-09-25", "Friday before AFL Grand Final"], ["2026-11-03", "Melbourne Cup Day"], ["2026-12-25", "Christmas Day"], ["2026-12-26", "Boxing Day"], ["2026-12-28", "Boxing Day additional"],
    ["2027-01-01", "New Year's Day"], ["2027-01-26", "Australia Day"], ["2027-03-08", "Labour Day"], ["2027-03-26", "Good Friday"], ["2027-03-27", "Easter Saturday"], ["2027-03-28", "Easter Sunday"], ["2027-03-29", "Easter Monday"], ["2027-04-25", "Anzac Day"], ["2027-06-14", "King's Birthday"], ["2027-10-01", "Friday before AFL Grand Final"], ["2027-11-02", "Melbourne Cup Day"], ["2027-12-25", "Christmas Day"], ["2027-12-26", "Boxing Day"], ["2027-12-27", "Christmas Day additional"], ["2027-12-28", "Boxing Day additional"],
    ["2028-01-01", "New Year's Day"], ["2028-01-03", "New Year's Day additional"], ["2028-01-26", "Australia Day"], ["2028-03-13", "Labour Day"], ["2028-04-14", "Good Friday"], ["2028-04-15", "Easter Saturday"], ["2028-04-16", "Easter Sunday"], ["2028-04-17", "Easter Monday"], ["2028-04-25", "Anzac Day"], ["2028-06-12", "King's Birthday"], ["2028-11-07", "Melbourne Cup Day"], ["2028-12-25", "Christmas Day"], ["2028-12-26", "Boxing Day"],
  ],
  QLD: [
    ["2026-01-01", "New Year's Day"], ["2026-01-26", "Australia Day"], ["2026-04-03", "Good Friday"], ["2026-04-04", "Easter Saturday"], ["2026-04-05", "Easter Sunday"], ["2026-04-06", "Easter Monday"], ["2026-04-25", "Anzac Day"], ["2026-05-04", "Labour Day"], ["2026-10-05", "King's Birthday"], ["2026-12-25", "Christmas Day"], ["2026-12-26", "Boxing Day"], ["2026-12-28", "Boxing Day additional"],
    ["2027-01-01", "New Year's Day"], ["2027-01-26", "Australia Day"], ["2027-03-26", "Good Friday"], ["2027-03-27", "Easter Saturday"], ["2027-03-28", "Easter Sunday"], ["2027-03-29", "Easter Monday"], ["2027-04-26", "Anzac Day (moved)"], ["2027-05-03", "Labour Day"], ["2027-10-04", "King's Birthday"], ["2027-12-25", "Christmas Day"], ["2027-12-26", "Boxing Day"], ["2027-12-27", "Christmas Day additional"], ["2027-12-28", "Boxing Day additional"],
    ["2028-01-01", "New Year's Day"], ["2028-01-03", "New Year's Day additional"], ["2028-01-26", "Australia Day"], ["2028-04-14", "Good Friday"], ["2028-04-15", "Easter Saturday"], ["2028-04-16", "Easter Sunday"], ["2028-04-17", "Easter Monday"], ["2028-04-25", "Anzac Day"], ["2028-05-01", "Labour Day"], ["2028-10-02", "King's Birthday"], ["2028-12-25", "Christmas Day"], ["2028-12-26", "Boxing Day"],
  ],
  SA: [
    ["2026-01-01", "New Year's Day"], ["2026-01-26", "Australia Day"], ["2026-03-09", "Adelaide Cup Day"], ["2026-04-03", "Good Friday"], ["2026-04-04", "Easter Saturday"], ["2026-04-05", "Easter Sunday"], ["2026-04-06", "Easter Monday"], ["2026-04-25", "Anzac Day"], ["2026-06-08", "King's Birthday"], ["2026-10-05", "Labour Day"], ["2026-12-25", "Christmas Day"], ["2026-12-26", "Proclamation Day"], ["2026-12-28", "Proclamation Day additional"],
    ["2027-01-01", "New Year's Day"], ["2027-01-26", "Australia Day"], ["2027-03-08", "Adelaide Cup Day"], ["2027-03-26", "Good Friday"], ["2027-03-27", "Easter Saturday"], ["2027-03-28", "Easter Sunday"], ["2027-03-29", "Easter Monday"], ["2027-04-25", "Anzac Day"], ["2027-06-14", "King's Birthday"], ["2027-10-04", "Labour Day"], ["2027-12-25", "Christmas Day"], ["2027-12-26", "Proclamation Day"], ["2027-12-27", "Christmas Day additional"], ["2027-12-28", "Proclamation Day additional"],
    ["2028-01-01", "New Year's Day"], ["2028-01-03", "New Year's Day additional"], ["2028-01-26", "Australia Day"], ["2028-03-13", "Adelaide Cup Day"], ["2028-04-14", "Good Friday"], ["2028-04-15", "Easter Saturday"], ["2028-04-16", "Easter Sunday"], ["2028-04-17", "Easter Monday"], ["2028-04-25", "Anzac Day"], ["2028-06-12", "King's Birthday"], ["2028-10-02", "Labour Day"], ["2028-12-25", "Christmas Day"], ["2028-12-26", "Proclamation Day"],
  ],
  WA: [
    ["2026-01-01", "New Year's Day"], ["2026-01-26", "Australia Day"], ["2026-03-02", "Labour Day"], ["2026-04-03", "Good Friday"], ["2026-04-05", "Easter Sunday"], ["2026-04-06", "Easter Monday"], ["2026-04-25", "Anzac Day"], ["2026-04-27", "Anzac Day additional"], ["2026-06-01", "Western Australia Day"], ["2026-09-28", "King's Birthday"], ["2026-12-25", "Christmas Day"], ["2026-12-26", "Boxing Day"], ["2026-12-28", "Boxing Day additional"],
    ["2027-01-01", "New Year's Day"], ["2027-01-26", "Australia Day"], ["2027-03-01", "Labour Day"], ["2027-03-26", "Good Friday"], ["2027-03-28", "Easter Sunday"], ["2027-03-29", "Easter Monday"], ["2027-04-25", "Anzac Day"], ["2027-04-26", "Anzac Day additional"], ["2027-06-07", "Western Australia Day"], ["2027-09-27", "King's Birthday"], ["2027-12-25", "Christmas Day"], ["2027-12-26", "Boxing Day"], ["2027-12-27", "Christmas Day additional"], ["2027-12-28", "Boxing Day additional"],
    ["2028-01-01", "New Year's Day"], ["2028-01-03", "New Year's Day additional"], ["2028-01-26", "Australia Day"], ["2028-03-13", "Labour Day"], ["2028-04-14", "Good Friday"], ["2028-04-15", "Easter Saturday"], ["2028-04-16", "Easter Sunday"], ["2028-04-17", "Easter Monday"], ["2028-04-25", "Anzac Day"], ["2028-06-12", "King's Birthday"], ["2028-11-13", "Western Australia Day"], ["2028-12-25", "Christmas Day"], ["2028-12-26", "Boxing Day"],
  ],
  TAS: [
    ["2026-01-01", "New Year's Day"], ["2026-01-26", "Australia Day"], ["2026-03-09", "Eight Hours Day"], ["2026-04-03", "Good Friday"], ["2026-04-06", "Easter Monday"], ["2026-04-25", "Anzac Day"], ["2026-06-08", "King's Birthday"], ["2026-12-25", "Christmas Day"], ["2026-12-28", "Boxing Day (moved)"],
    ["2027-01-01", "New Year's Day"], ["2027-01-26", "Australia Day"], ["2027-03-08", "Eight Hours Day"], ["2027-03-26", "Good Friday"], ["2027-03-28", "Easter Sunday"], ["2027-03-29", "Easter Monday"], ["2027-04-25", "Anzac Day"], ["2027-06-14", "King's Birthday"], ["2027-12-27", "Christmas Day (moved)"], ["2027-12-28", "Boxing Day (moved)"],
    ["2028-01-03", "New Year's Day (moved)"], ["2028-01-26", "Australia Day"], ["2028-03-13", "Eight Hours Day"], ["2028-04-14", "Good Friday"], ["2028-04-16", "Easter Sunday"], ["2028-04-17", "Easter Monday"], ["2028-04-25", "Anzac Day"], ["2028-06-12", "King's Birthday"], ["2028-12-25", "Christmas Day"], ["2028-12-26", "Boxing Day"],
  ],
  ACT: [
    ["2026-01-01", "New Year's Day"], ["2026-01-26", "Australia Day"], ["2026-03-09", "Canberra Day"], ["2026-04-03", "Good Friday"], ["2026-04-04", "Easter Saturday"], ["2026-04-05", "Easter Sunday"], ["2026-04-06", "Easter Monday"], ["2026-04-25", "Anzac Day"], ["2026-04-27", "Anzac Day additional"], ["2026-06-01", "Reconciliation Day"], ["2026-06-08", "King's Birthday"], ["2026-10-05", "Labour Day"], ["2026-12-25", "Christmas Day"], ["2026-12-26", "Boxing Day"], ["2026-12-28", "Boxing Day additional"],
    ["2027-01-01", "New Year's Day"], ["2027-01-26", "Australia Day"], ["2027-03-08", "Canberra Day"], ["2027-03-26", "Good Friday"], ["2027-03-27", "Easter Saturday"], ["2027-03-28", "Easter Sunday"], ["2027-03-29", "Easter Monday"], ["2027-04-25", "Anzac Day"], ["2027-04-26", "Anzac Day additional"], ["2027-05-31", "Reconciliation Day"], ["2027-06-14", "King's Birthday"], ["2027-10-04", "Labour Day"], ["2027-12-25", "Christmas Day"], ["2027-12-26", "Boxing Day"], ["2027-12-27", "Christmas Day additional"], ["2027-12-28", "Boxing Day additional"],
    ["2028-01-01", "New Year's Day"], ["2028-01-03", "New Year's Day additional"], ["2028-01-26", "Australia Day"], ["2028-03-13", "Canberra Day"], ["2028-04-14", "Good Friday"], ["2028-04-15", "Easter Saturday"], ["2028-04-16", "Easter Sunday"], ["2028-04-17", "Easter Monday"], ["2028-04-25", "Anzac Day"], ["2028-05-29", "Reconciliation Day"], ["2028-06-12", "King's Birthday"], ["2028-10-02", "Labour Day"], ["2028-12-25", "Christmas Day"], ["2028-12-26", "Boxing Day"],
  ],
  NT: [
    ["2026-01-01", "New Year's Day"], ["2026-01-26", "Australia Day"], ["2026-04-03", "Good Friday"], ["2026-04-04", "Easter Saturday"], ["2026-04-05", "Easter Sunday"], ["2026-04-06", "Easter Monday"], ["2026-04-25", "Anzac Day"], ["2026-05-04", "May Day"], ["2026-06-08", "King's Birthday"], ["2026-08-03", "Picnic Day"], ["2026-12-25", "Christmas Day"], ["2026-12-26", "Boxing Day"], ["2026-12-28", "Boxing Day additional"],
    ["2027-01-01", "New Year's Day"], ["2027-01-26", "Australia Day"], ["2027-03-26", "Good Friday"], ["2027-03-27", "Easter Saturday"], ["2027-03-28", "Easter Sunday"], ["2027-03-29", "Easter Monday"], ["2027-04-26", "Anzac Day (moved)"], ["2027-05-03", "May Day"], ["2027-06-14", "King's Birthday"], ["2027-08-02", "Picnic Day"], ["2027-12-25", "Christmas Day"], ["2027-12-26", "Boxing Day"], ["2027-12-27", "Christmas Day additional"], ["2027-12-28", "Boxing Day additional"],
    ["2028-01-01", "New Year's Day"], ["2028-01-03", "New Year's Day additional"], ["2028-01-26", "Australia Day"], ["2028-04-14", "Good Friday"], ["2028-04-15", "Easter Saturday"], ["2028-04-16", "Easter Sunday"], ["2028-04-17", "Easter Monday"], ["2028-04-25", "Anzac Day"], ["2028-05-01", "May Day"], ["2028-06-12", "King's Birthday"], ["2028-08-07", "Picnic Day"], ["2028-12-25", "Christmas Day"], ["2028-12-26", "Boxing Day"],
  ],
}

export function isAuState(value: string): value is AuState {
  return (AU_STATES as readonly string[]).includes(value)
}

export function stateHolidays(state: AuState): [string, string][] {
  return DATA[state]
}
