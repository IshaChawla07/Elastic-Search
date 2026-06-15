const express = require("express");
const cors = require("cors");
const { Client } = require("@elastic/elasticsearch");

const app = express();
app.use(cors());
app.use(express.json());

const client = new Client({ node: "http://localhost:9200" });

const INDEX_NAME = "students2";

const KEYWORD_FIELDS = [
  "email",
  "phone_no",
  "branch",
  "country",
  "sports_played"
];

const NAME_FIELDS = ["name", "father_name", "mother_name"];

app.get("/", (req, res) => {
  res.send("Backend is running");
});

function makePhraseVariants(value) {
  const trimmed = value.trim();
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length < 2) {
    return [trimmed];
  }
  const reversed = parts.slice().reverse().join(" ");
  return Array.from(new Set([trimmed, reversed]));
}

// Helper function for better name search
function getNameQuery(field, value) {
  const trimmed = value.trim();
  const phraseVariants = makePhraseVariants(trimmed);
  const hasMultipleWords = phraseVariants.length > 1;

  return {
    bool: {
      should: [
        ...phraseVariants.map((phrase) => ({
          match_phrase: {
            [field]: {
              query: phrase,
              analyzer: "standard",
              boost: 18,
              slop: 1
            }
          }
        })),
        ...(hasMultipleWords
          ? [
              {
                match: {
                  [field]: {
                    query: trimmed,
                    fuzziness: "AUTO",
                    operator: "and",
                    boost: 6,
                    minimum_should_match: "100%"
                  }
                }
              }
            ]
          : [
              {
                fuzzy: {
                  [field]: {
                    value: trimmed,
                    fuzziness: "AUTO",
                    prefix_length: 1,
                    boost: 8
                  }
                }
              }
            ]),
        {
          match: {
            [field]: {
              query: trimmed,
              fuzziness: 1,
              prefix_length: 2,
              operator: "and",
              boost: 3,
              minimum_should_match: "100%"
            }
          }
        }
      ],
      minimum_should_match: 1
    }
  };
}

// ---------------- GLOBAL SEARCH ----------------

app.post(["/global-search", "/api/global-search"], async (req, res) => {
  try {
    const { query } = req.body;

    if (!query || query.trim() === "") {
      return res.json([]);
    }

    const textHighlightFields = [
      "name",
      "father_name",
      "mother_name",
      "school_name",
      "address",
      "biodata",
      "hobbies",
      "area_of_interest",
      "projects",
      "certifications",
      "achievements",
      "medical_details",
      "motivational_statement",
      "career_goal",
      "award_details"
    ].reduce((acc, fieldName) => {
      acc[fieldName] = {};
      return acc;
    }, {});

    const phraseVariants = makePhraseVariants(query);

    const result = await client.search({
      index: INDEX_NAME,
      size: 50,
      body: {
        query: {
          bool: {
            should: [
              ...phraseVariants.flatMap((phrase) => [
                {
                  match_phrase: {
                    name: {
                      query: phrase,
                      analyzer: "standard",
                      boost: 20,
                      slop: 1
                    }
                  }
                },
                {
                  match_phrase: {
                    father_name: {
                      query: phrase,
                      analyzer: "standard",
                      boost: 14,
                      slop: 1
                    }
                  }
                },
                {
                  match_phrase: {
                    mother_name: {
                      query: phrase,
                      analyzer: "standard",
                      boost: 14,
                      slop: 1
                    }
                  }
                }
              ]),
              {
                multi_match: {
                  query: query,
                  fields: [
                    "name^6",
                    "father_name^5",
                    "mother_name^5"
                  ],
                  type: "best_fields",
                  operator: "and",
                  fuzziness: 1,
                  minimum_should_match: "100%",
                  boost: 10,
                  prefix_length: 2,
                  max_expansions: 20
                }
              },
              {
                simple_query_string: {
                  query: query,
                  fields: [
                    "name^4",
                    "father_name^3",
                    "mother_name^3",
                    "school_name^3",
                    "address",
                    "biodata",
                    "hobbies",
                    "area_of_interest",
                    "projects",
                    "certifications",
                    "achievements",
                    "medical_details",
                    "motivational_statement",
                    "career_goal",
                    "award_details"
                  ],
                  default_operator: "and",
                  lenient: true,
                  boost: 5
                }
              },
              {
                multi_match: {
                  query: query,
                  fields: [
                    "name^3",
                    "father_name^2",
                    "mother_name^2",
                    "school_name^2",
                    "address",
                    "biodata",
                    "hobbies",
                    "area_of_interest",
                    "projects",
                    "certifications",
                    "achievements",
                    "medical_details",
                    "motivational_statement",
                    "career_goal",
                    "award_details"
                  ],
                  fuzziness: 1,
                  prefix_length: 2,
                  max_expansions: 20
                }
              },
              ...KEYWORD_FIELDS.map((f) => ({
                wildcard: {
                  [f]: {
                    value: `*${query}*`,
                    case_insensitive: true,
                    boost: 2
                  }
                }
              }))
            ],
            minimum_should_match: 1
          }
        },
        highlight: {
          pre_tags: ["<mark>"],
          post_tags: ["</mark>"],
          fields: textHighlightFields,
          require_field_match: false
        },
        sort: [
          {
            _score: {
              order: "desc"
            }
          }
        ]
      }
    });

    res.json(result.hits.hits.map((h) => ({
      ...h._source,
      _highlight: h.highlight
    })));

  } catch (error) {
    const message =
      error.meta?.body?.error?.reason ||
      error.meta?.body?.error ||
      error.message;

    console.error("Global Search Error:", message);

    res.status(500).json({ error: message });
  }
});

// ---------------- HEALTH CHECK ----------------

app.get("/health", async (req, res) => {
  try {
    await client.ping();
    res.json({ ok: true });
  } catch (error) {
    const message =
      error.meta?.body?.error?.reason ||
      error.meta?.body?.error ||
      error.message;

    res.status(500).json({
      ok: false,
      error: message
    });
  }
});

// ---------------- ENTITY SEARCH ----------------

app.post(["/entity-search", "/api/entity-search"], async (req, res) => {
  try {
    const { field, value } = req.body;

    if (!field || !value) {
      return res.json([]);
    }

    let esQuery;

    // Keyword fields
    if (KEYWORD_FIELDS.includes(field)) {
      esQuery = {
        wildcard: {
          [field]: {
            value: `*${value}*`,
            case_insensitive: true
          }
        }
      };
    }

    // Name fields with improved fuzzy search
    else if (NAME_FIELDS.includes(field)) {
      esQuery = getNameQuery(field, value);
    }

    // Other text fields
    else {
      esQuery = {
        match: {
          [field]: {
            query: value,
            fuzziness: "AUTO"
          }
        }
      };
    }

    const body = {
      query: esQuery,
      sort: [
        {
          _score: {
            order: "desc"
          }
        }
      ]
    };

    if (!KEYWORD_FIELDS.includes(field)) {
      body.highlight = {
        pre_tags: ["<mark>"],
        post_tags: ["</mark>"],
        fields: {
          [field]: {}
        },
        require_field_match: false
      };
    }

    const result = await client.search({
      index: INDEX_NAME,
      size: 50,
      body
    });

    res.json(result.hits.hits.map((h) => ({
      ...h._source,
      _highlight: h.highlight
    })));

  } catch (error) {
    const message =
      error.meta?.body?.error?.reason ||
      error.meta?.body?.error ||
      error.message;

    console.error("Entity Search Error:", message);

    res.status(500).json({ error: message });
  }
});

// ---------------- START SERVER ----------------

const startServer = async () => {
  try {
    await client.ping();

    app.listen(5000, () => {
      console.log("Server running on http://localhost:5000");
    });
  } catch (err) {
    console.error("Elasticsearch connection failed:", err.message);
    process.exit(1);
  }
};

startServer();