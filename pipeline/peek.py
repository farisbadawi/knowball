import sys, wiki, tables
for t in sys.argv[1:]:
    h = wiki.html(t, fetch=False)
    if h is None: print('##', t, 'NOT YET'); continue
    print('##', t)
    for head, hd, rows in tables.tables(h)[:9]: print('  ', head[:46], '|', len(rows), '|', [x[:16] for x in hd][:11], '|', [x[:18] for x in rows[min(2, len(rows) - 1)]][:11])
