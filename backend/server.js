const express = require("express");
const cors = require("cors");
const { Client } = require("@elastic/elasticsearch");

const app = express();
app.use(cors());
app.use(express.json());

const client = new Client({ node: "http://localhost:9200" });
const INDEX_NAME = "students2";
const KEYWORD_FIELDS = ["email", "phone_no", "branch", "country", "sports_played"];

app.get("/", (req, res) => res.send("Backend is running"));

app.post(["/global-search", "/api/global-search"], async (req, res) => {
  try {
    const { query } = req.body;
    if (!query) return res.json([]);
    const result = await client.search({
      index: INDEX_NAME,
      size: 50,
      body: {
        query: {
          bool: {
            should: [
              { multi_match: { query: query, fields: ["name","father_name","mother_name","school_name","address","biodata","hobbies","area_of_interest","projects","certifications","achievements","medical_details","motivational_statement","career_goal","award_details"], fuzziness: "AUTO" } },
              ...KEYWORD_FIELDS.map(f => ({ wildcard: { [f]: { value: "*" + query + "*", case_insensitive: true } } }))
            ],
            minimum_should_match: 1
          }
        }
      }
    });
    res.json(result.hits.hits.map(h => h._source));
  } catch (error) {
    const message =
      error.meta?.body?.error?.reason || error.meta?.body?.error || error.message;
    console.error("Global Search Error:", message);
    res.status(500).json({ error: message });
  }
});

app.get('/health', async (req, res) => {
  try {
    await client.ping();
    res.json({ ok: true });
  } catch (error) {
    const message =
      error.meta?.body?.error?.reason || error.meta?.body?.error || error.message;
    res.status(500).json({ ok: false, error: message });
  }
});

app.post(["/entity-search", "/api/entity-search"], async (req, res) => {
  try {
    const { field, value } = req.body;
    if (!field || !value) return res.json([]);
    const esQuery = KEYWORD_FIELDS.includes(field)
      ? { wildcard: { [field]: { value: "*" + value + "*", case_insensitive: true } } }
      : { match: { [field]: { query: value, fuzziness: "AUTO" } } };
    const result = await client.search({
      index: INDEX_NAME,
      size: 50,
      body: { query: esQuery }
    });
    res.json(result.hits.hits.map(h => h._source));
  } catch (error) {
    const message =
      error.meta?.body?.error?.reason || error.meta?.body?.error || error.message;
    console.error("Entity Search Error:", message);
    res.status(500).json({ error: message });
  }
});

const startServer = async () => {
  try {
    await client.ping();
    app.listen(5000, () => console.log("Server running on http://localhost:5000"));
  } catch (err) {
    console.error("Elasticsearch connection failed:", err.message);
    process.exit(1);
  }
};

startServer();
