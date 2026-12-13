// Finds the students a free-text question is about. A named person, named areas
// or "all areas" take priority over the area dropdown.
function selectStudents(question, rows, area) {
  const raw = String(question || '').trim();
  const norm = (s) =>
    ` ${s
      .toLowerCase()
      .replace(/(\d)\s*[-–]\s*(?=\d)/g, '$1 to ')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()} `;
  const text = norm(raw);
  const has = (phrase) => text.includes(norm(phrase));
  const unique = (key) => [...new Set(rows.map((r) => r[key]))];
  const list = (items) =>
    items.length > 1 ? `${items.slice(0, -1).join(', ')} and ${items.at(-1)}` : items.join();
  const fail = (error, person) => ({ rows: [], scope: '', person, error });

  const prefixes = [...new Set(rows.map((r) => r.id.split('-')[0]))].join('|');
  const idPattern = new RegExp(`\\b(?:(${prefixes})[-–\\s]?|([a-z]{2})[-–]?)(\\d+)\\b`, 'gi');
  const ids = [...raw.matchAll(idPattern)].map(
    (m) => `${(m[1] || m[2]).toUpperCase()}-${m[3].padStart(3, '0')}`,
  );
  const bareId = raw.match(/\bid\s*(?:number|no\.?)?\s*[:#]?\s*(\d+)\b/i);
  if (bareId) ids.push(bareId[1]);
  const unknownIds = [...new Set(ids)].filter((id) => !rows.some((r) => r.id === id));
  if (unknownIds.length) return fail(`No student with ID ${list(unknownIds)} in the register.`, true);

  // "Lerato Smith" must not quietly open Lerato Mokwena's file.
  const nameWords = new Set(rows.flatMap((r) => r.name.split(' ')).map((w) => w.toLowerCase()));
  const isName = (word) => nameWords.has(word.toLowerCase());
  const isFull = (pair) => rows.some((r) => r.name.toLowerCase() === pair.toLowerCase());
  for (const [, cue, first, last] of raw.matchAll(
    /(?=(?:\b(student|about|for|named|called|is|does|has|did)\s+)?\b([a-z]+)\s+([a-z]+))/gi,
  )) {
    const capitals = /^[A-Z][a-z]/.test(first) && /^[A-Z][a-z]/.test(last);
    const mismatch =
      (isName(first) && (isName(last) || capitals)) ||
      (cue && capitals && isName(last) && !/^(Mr|Mrs|Ms|Miss)$/.test(first));
    const stranger =
      /^(student|named|called|about)$/i.test(cue || '') &&
      capitals &&
      !isName(last) &&
      ![...unique('institution'), ...unique('course'), ...unique('area')].some((v) =>
        norm(v).includes(norm(first)),
      );
    if ((mismatch || stranger) && !isFull(`${first} ${last}`))
      return fail(`No student named ${first} ${last} in the register.`, true);
  }
  const vocabulary = norm(
    `${rows.map((r) => `${r.name} ${r.area} ${r.course} ${r.institution}`).join(' ')} Durban KwaZulu-Natal KZN Year January February March April May June July August September October November December`,
  );
  const stray = (pattern) =>
    [...raw.matchAll(pattern)].map((m) => m[1]).find((word) => !vocabulary.includes(norm(word)));
  const strayName = stray(/\s([A-Z][a-z]+)['’]s\b/g);
  if (strayName) return fail(`No student named ${strayName} in the register.`, true);
  const strayArea = stray(/\b(?:live|lives|living|students?|based) (?:in|from) ([A-Z][a-z]+)/g);
  if (strayArea) return fail(`${strayArea} is not an area in the register.`, false);
  if (
    /\b(in|from) (soweto|alexandra|diepsloot|cape town|johannesburg|pretoria|pinetown|verulam|sandton|gauteng)\b/.test(
      text,
    )
  )
    return fail('This example covers Umlazi, Chatsworth and Phoenix only.', false);
  const full = rows.filter((r) => has(r.name));
  const taken = new Set(full.flatMap((r) => r.name.split(' ')));
  const people = rows.filter(
    (r) =>
      ids.includes(r.id) || full.includes(r) || r.name.split(' ').some((w) => !taken.has(w) && has(w)),
  );
  if (people.length)
    return {
      rows: people,
      scope: list(people.map((r) => `${r.name} (${r.id}, ${r.area})`)),
      person: true,
      error: '',
    };

  const digits = {
    one: '1',
    two: '2',
    three: '3',
    four: '4',
    five: '5',
    first: '#1',
    second: '#2',
    third: '#3',
    fourth: '#4',
    fifth: '#5',
  };
  const yearText = text
    .replace(/\b[a-z]+\b/g, (w) => digits[w] || w)
    .replace(/\b(\d)(?:st|nd|rd|th)\b/g, '#$1');
  const yearMatches =
    yearText.match(/\byears? \d(?:(?: and| or| to)? \d)*\b|#\d(?:(?: and| or| to)? #\d)* years?\b/g) ||
    [];
  const years = [
    ...new Set(
      yearMatches.flatMap((m) => {
        const found = m.match(/\d/g).map(Number);
        return m.includes(' to ')
          ? Array.from({ length: Math.max(0, found[1] - found[0] + 1) }, (_, i) => found[0] + i)
          : found;
      }),
    ),
  ].sort();
  const badYears = years.filter((y) => !unique('year').includes(y));
  if (badYears.length)
    return fail(
      `No students in year ${list(badYears)}. The register has years ${list(unique('year').sort())}.`,
      false,
    );

  const institutions = unique('institution').filter((name) => has(name.replace(/ \S+$/, '')));
  const engineering = unique('course').filter((c) => / Engineering$/.test(c));
  const branches = engineering.filter((c) => has(c.split(' ')[0]));
  const courses = unique('course').filter(
    (c) =>
      has(c) ||
      (has('engineering') && (branches.length ? branches : engineering).includes(c)) ||
      (c === 'Information Technology' && /\bIT\b/.test(raw) && /[a-z]/.test(raw)),
  );
  const allAreas =
    /\b(durban|kwazulu natal|kzn|by area|per area|each area|which area|most students)\b/.test(text) ||
    /\b(?:all|every|any|across) (?:of )?(?:the )?(?:three |3 )?(?:home )?areas?\b/.test(text);
  const named = allAreas ? [] : unique('area').filter(has);
  const areas = named.length ? named : allAreas || !area || area === 'All areas' ? [] : [area];
  const matches = (values, value) => !values.length || values.includes(value);
  const scope = [
    areas.length ? list(areas) : 'All areas',
    years.length && `year ${list(years)}`,
    list(courses),
    list(institutions),
  ];
  return {
    rows: rows.filter(
      (r) =>
        matches(areas, r.area) &&
        matches(years, r.year) &&
        matches(courses, r.course) &&
        matches(institutions, r.institution),
    ),
    scope: scope.filter(Boolean).join(', '),
    person: false,
    error: '',
  };
}
