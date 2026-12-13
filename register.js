// Synthetic records for the walkthrough. Every student and college is invented.
window.register = (() => {
  const names =
    `Lerato Mokwena,Sipho Dladla,Nomvula Khoza,Thabang Moloi,Ayanda Zwane,Kagiso Letsoalo,Zanele Mthethwa,Tshepo Radebe,Palesa Motaung,Bongani Shabangu,Refilwe Tsotetsi,Mandla Nkabinde,Dineo Seabi,Lwazi Gumede,Naledi Phiri,Sibusiso Hadebe,Boitumelo Kekana,Nokuthula Msimang,Katlego Mabaso,Thandeka Buthelezi,Itumeleng Selepe,Musa Ndaba,Keabetswe Molapo,Andile Xaba,
Rendani Netshifhefhe,Precious Makhubela,Tumelo Ramaphala,Fikile Mnisi,Lindani Cele,Mpho Mashego,Busisiwe Sithole,Vusi Maseko,Khanyisile Ngobeni,Tebogo Lekalakala,Siyabonga Majola,Amogelang Tladi,Hlengiwe Ntuli,Karabo Maponya,Themba Mahlangu,Lesedi Chauke,
Nomfundo Jali,Ofentse Mogale,Xolani Sibeko,Rorisang Thobejane,Zinhle Nxumalo,Johannes Malatji,Unathi Mbatha,Masego Dikgale,Wandile Skosana,Livhuwani Mudau,Samkelo Tshabalala,Gugu Mabena`.split(
      /,\s*/,
    );
  const institutions = [
    'Marula Bay College',
    'Copper Reef College',
    'Blue Crane Institute',
    'Kite Hill College',
    'Amber Veld College',
  ];
  const courses = [
    'Nursing',
    'Accounting',
    'Civil Engineering',
    'Information Technology',
    'Teaching',
    'Electrical Engineering',
    'Social Work',
  ];
  // 13 awards total R270 000. Four rounds cover 52 students and total R1 080 000.
  const awards = [
    18000, 24000, 20000, 22000, 16000, 25000, 21000, 19000, 23000, 20500, 17500, 24500, 19500,
  ];
  const paidShare = [0.25, 0.4, 0.3, 0.5, 0.35];
  const issues = {
    'UM-014': 'payment',
    'CH-003': 'payment',
    'UM-021': 'document',
    'CH-007': 'document',
    'UM-008': 'renewal',
    'PH-011': 'renewal',
  };
  return [
    ['UM', 'Umlazi', 24],
    ['CH', 'Chatsworth', 16],
    ['PH', 'Phoenix', 12],
  ]
    .flatMap(([prefix, area, count]) =>
      Array.from({ length: count }, (_, n) => ({
        id: `${prefix}-${String(n + 1).padStart(3, '0')}`,
        area,
      })),
    )
    .map(({ id, area }, i) => {
      const award = awards[i % awards.length];
      return {
        id,
        name: names[i],
        area,
        institution: institutions[i % institutions.length],
        course: courses[i % courses.length],
        year: (i % 3) + 1,
        award,
        paid: Math.round((award * paidShare[i % paidShare.length]) / 100) * 100,
        issue: issues[id] || '',
      };
    });
})();
