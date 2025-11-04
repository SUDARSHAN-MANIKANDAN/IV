import Papa from "papaparse";

/**
 * Load CSVs from public/ and merge rows by a conservative key:
 * school + sex + age + address + famsize + Pstatus
 * If no exact match, keep single-subject rows too.
 */
export async function loadAndPrepare() {
  const [matRes, porRes] = await Promise.all([
    fetch("/student-mat.csv"),
    fetch("/student-por.csv")
  ]);

  const [matText, porText] = await Promise.all([matRes.text(), porRes.text()]);

  const mat = Papa.parse(matText, { header: true, skipEmptyLines: true }).data;
  const por = Papa.parse(porText, { header: true, skipEmptyLines: true }).data;

  // helper to normalize keys
  const keyOf = (r) => `${r.school}||${r.sex}||${r.age}||${r.address}||${r.famsize}||${r.Pstatus}`;

  const map = new Map();
  mat.forEach(r => {
    map.set(keyOf(r) + '||mat', { ...r, _subject: 'Math' });
  });
  por.forEach(r => {
    const k = keyOf(r);
    const keyMat = k + '||mat';
    if (map.has(keyMat)) {
      // merge with existing math row
      const merged = { ...map.get(keyMat), ...r, _subject: 'Both' };
      map.set(k + '||both', merged);
      map.delete(keyMat);
    } else {
      map.set(k + '||por', { ...r, _subject: 'Portuguese' });
    }
  });

  // collect results; also include unmatched mat rows
  const rows = [];
  for (const v of map.values()) rows.push(v);

  // Derived standard fields and safe numeric casting
  const parseNum = (x) => {
    const n = Number(x);
    return Number.isFinite(n) ? n : null;
  };

  const out = rows.map(r => {
    const GradeMath = parseNum(r.G3 ?? r['G3'] ?? r.G3_math ?? r.G3_mat);
    const GradePor = parseNum(r.G3_por ?? r['G3_por'] ?? r.G3_p);
    const studytime = parseNum(r.studytime ?? r.studytime_por);
    const absences = parseNum(r.absences ?? r.absences_por ?? 0);
    const failures = parseNum(r.failures ?? r.failures_por ?? 0);

    // avg final: prioritize available grades
    let avgFinal = null;
    if (GradeMath != null && GradePor != null) avgFinal = (GradeMath + GradePor) / 2;
    else if (GradeMath != null) avgFinal = GradeMath;
    else if (GradePor != null) avgFinal = GradePor;

    return {
      // raw
      ...r,
      // standardized keys
      G3_math: GradeMath,
      G3_por: GradePor,
      studytime: studytime,
      absences: absences,
      failures: failures,
      avgFinal: avgFinal,
      // convenience buckets
      studyBucket: studytime == null ? "Unknown" : studytime === 1 ? "Low" : studytime === 2 ? "Med" : studytime === 3 ? "High" : "Very High",
      absenceBucket: absences == null ? "Unknown" : (absences === 0 ? "0" : absences <=5 ? "1-5" : absences <=10 ? "6-10" : "10+"),
      passFlag: avgFinal != null ? (avgFinal >= 10 ? "Pass" : "Fail") : "Unknown"
    };
  });

  console.log("Loaded dataset rows:", out.length);
  return out;
}
