function downloadFile(name, data, type) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([data], { type }));
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
}
function downloadWord() {
  const xml = (value) =>
    String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const paragraph = (text, size = 21, bold = false, after = 85) =>
    `<w:p><w:pPr><w:spacing w:after="${after}"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Calibri"/>${bold ? '<w:b/>' : ''}<w:color w:val="${bold ? '164B40' : '192E29'}"/><w:sz w:val="${size}"/></w:rPr><w:t xml:space="preserve">${xml(text)}</w:t></w:r></w:p>`;
  const table = (rows, widths) =>
    `<w:tbl><w:tblPr><w:tblW w:w="9650" w:type="dxa"/><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>${widths.map((n) => `<w:gridCol w:w="${n}"/>`).join('')}</w:tblGrid>${rows.map((row, i) => '<w:tr>' + row.map((value, j) => `<w:tc><w:tcPr><w:tcW w:w="${widths[j]}" w:type="dxa"/><w:shd w:fill="${i === 0 ? 'D8E8DE' : i % 2 ? 'F3F6F2' : 'FFFFFF'}"/></w:tcPr>${paragraph(value, 18, i === 0 || i === rows.length - 1, 55)}</w:tc>`).join('') + '</w:tr>').join('')}</w:tbl>`;
  const report = $('boardContent');
  const titles = [...report.querySelectorAll('h2')].map((x) => x.textContent);
  const figures = [...report.querySelectorAll('dl')].map((list) =>
    [...list.children].map((row) => [...row.children].map((c) => c.textContent)),
  );
  const costs = [...report.querySelectorAll('tr')].map((row) =>
    [...row.cells].map((c) => c.textContent),
  );
  const body =
    paragraph('IQRAA TRUST CASE STUDY     /     DURBAN     /     15 MARCH 2026', 18, true) +
    paragraph('Bursary board report', 38, true) +
    paragraph('Fictional example for discussion. These are not Iqraa Trust’s records or policies.', 19) +
    paragraph(titles[0], 25, true) +
    [...report.querySelectorAll('.decision p')].map((el) => paragraph(el.textContent, 20)).join('') +
    table(
      [
        ['Bursary commitments', 'Amount', 'Open cases', 'Count or amount'],
        ...figures[0].map((row, i) => [...row, ...figures[1][i]]),
      ],
      [2850, 1750, 2600, 2450],
    ) +
    paragraph('Operating costs', 25, true) +
    table(costs, [2750, 1450, 1550, 2100, 1800]) +
    paragraph('Controls', 25, true) +
    [...report.querySelectorAll('.panel:last-child p')]
      .map((el) => paragraph(el.textContent, 19))
      .join('') +
    paragraph('Board decision and responsible person', 22, true) +
    paragraph('____________________________________________________________________________');
  const parts = {
    '[Content_Types].xml':
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    '_rels/.rels':
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    'word/document.xml': `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1000" w:right="1128" w:bottom="1000" w:left="1128"/></w:sectPr></w:body></w:document>`,
  };
  const zip = fflate.zipSync(
    Object.fromEntries(Object.entries(parts).map(([name, str]) => [name, fflate.strToU8(str)])),
  );
  downloadFile(
    'Durban-board-report.docx',
    zip,
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  );
}
