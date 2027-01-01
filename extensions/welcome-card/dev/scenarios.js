/* Made-up people for previewing this extension without Tableau.
 * Open dev/preview.html?scenario=<name>&cfg={...} */
/* global MockTableau */
(function () {
  const p = (n) => String(n).padStart(2, '0'); const S = (M, v) => (v === null ? M.dv('%null%', null, 'Null') : M.dv(v, v, v));
  const day = (back) => { const d = new Date(Date.now() - back * 86400000); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
  const card = (M, name, user, until, refresh) => { const all = [['name', 'Viewer Name', name], ['user', 'Viewer User', user], ['until', 'AGG(Data Until)', until], ['refresh', 'AGG(Last Refresh)', refresh]].filter((x) => x[2] !== undefined); return { columns: all.map((x) => x[1]), types: all.map(() => 'string'), data: [all.map((x) => S(M, x[2]))], encodings: all.map((x) => ({ id: x[0], field: M.field(x[1]) })) }; };
  MockTableau.scenario('on time', (M) => card(M, 'Sara Adams', 'sara.adams', day(1), day(0) + ' 07:12:33'));
  MockTableau.scenario('late', (M) => card(M, 'Sara Adams', 'sara.adams', day(3), day(2) + ' 07:12:33'));
  MockTableau.scenario('long name', (M) => card(M, 'Maximiliane Alexandra Featherstonehaugh', 'max', day(1), day(0) + ' 07:12:33'));
  MockTableau.scenario('arabic', (M) => card(M, 'سارة أحمد', 'sara', day(1), day(0) + ' 07:12:33'));
  MockTableau.scenario('no name', (M) => card(M, 'guest', 'guest', day(1), day(0) + ' 07:12:33'));
  MockTableau.scenario('refresh only', (M) => card(M, 'Omar Hill', undefined, undefined, day(0) + ' 07:12:33'));
  MockTableau.scenario('no dates', (M) => card(M, 'Omar Hill', undefined, null, 'soon'));
  MockTableau.scenario('empty', () => ({ columns: [], data: [], encodings: [] }));
})();
