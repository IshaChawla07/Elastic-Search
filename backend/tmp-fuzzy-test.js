const { Client } = require('@elastic/elasticsearch');
const client = new Client({ node: 'http://localhost:9200' });

const currentQuery = (q) => ({
  bool: {
    should: [
      {
        match_phrase: {
          name: {
            query: q,
            boost: 12
          }
        }
      },
      {
        fuzzy: {
          name: {
            value: q,
            fuzziness: 'AUTO',
            prefix_length: 1,
            boost: 10
          }
        }
      },
      {
        match: {
          name: {
            query: q,
            fuzziness: 1,
            prefix_length: 2,
            operator: 'and',
            boost: 3
          }
        }
      }
    ],
    minimum_should_match: 1
  }
});

const fuzzyOnly = (q) => ({
  fuzzy: {
    name: {
      value: q,
      fuzziness: 'AUTO',
      prefix_length: 1
    }
  }
});

(async () => {
  for (const q of ['vaanya', 'Antointe Perret']) {
    console.log('\n=== QUERY:', q);
    const cur = await client.search({ index: 'students2', size: 10, body: { query: currentQuery(q) } });
    console.log('current shape:', cur.hits.hits.map((h) => ({ score: h._score, name: h._source.name })));
    const fz = await client.search({ index: 'students2', size: 10, body: { query: fuzzyOnly(q) } });
    console.log('fuzzy only:', fz.hits.hits.map((h) => ({ score: h._score, name: h._source.name })));
  }
})();
