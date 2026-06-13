import React, { useState } from "react";
import axios from "axios";
import "./App.css";

const API_BASE = "http://localhost:5000";

// Exact ES field names from the index mapping
const FIELD_OPTIONS = [
  { value: "name", label: "Student Name" },
  { value: "father_name", label: "Father Name" },
  { value: "mother_name", label: "Mother Name" },
  { value: "email", label: "Email" },
  { value: "phone_no", label: "Phone Number" },
  { value: "address", label: "Address" },
  { value: "school_name", label: "School Name" },
  { value: "branch", label: "Branch" },
  { value: "country", label: "Country" },
  { value: "hobbies", label: "Hobbies" },
  { value: "area_of_interest", label: "Area of Interest" },
  { value: "projects", label: "Projects" },
  { value: "certifications", label: "Certifications" },
  { value: "achievements", label: "Achievements" },
  { value: "award_details", label: "Award Details" },
  { value: "medical_details", label: "Medical Details" },
  { value: "motivational_statement", label: "Motivational Statement" },
  { value: "career_goal", label: "Career Goal" },
  { value: "sports_played", label: "Sports Played" },
  { value: "biodata", label: "Biodata" },
];

function formatKey(key) {
  return key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function App() {
  const [globalText, setGlobalText] = useState("");
  const [field, setField] = useState("");
  const [entityValue, setEntityValue] = useState("");
  const [results, setResults] = useState([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const globalSearch = async () => {
    if (!globalText.trim()) return;
    setLoading(true);
    setErrorMsg("");
    setResults([]);
    setSearched(false);
    try {
      const res = await axios.post(`${API_BASE}/global-search`, {
        query: globalText,
      });
      setResults(res.data);
      setSearched(true);
    } catch (error) {
      console.error(error);
      const msg = error.response?.data?.error || error.message || "Global search failed";
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  const entitySearch = async () => {
    if (!field || !entityValue.trim()) return;
    setLoading(true);
    setErrorMsg("");
    setResults([]);
    setSearched(false);
    try {
      const res = await axios.post(`${API_BASE}/entity-search`, {
        field,
        value: entityValue,
      });
      setResults(res.data);
      setSearched(true);
    } catch (error) {
      console.error(error);
      const msg = error.response?.data?.error || error.message || "Entity search failed";
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e, searchFn) => {
    if (e.key === "Enter") searchFn();
  };

  return (
    <div className="app-container">
      <h1 className="title">Student Search Portal</h1>

      {/* Global Search */}
      <div className="search-card">
        <h2>Global Search</h2>
        <input
          type="text"
          placeholder="Search anything..."
          value={globalText}
          onChange={(e) => setGlobalText(e.target.value)}
          onKeyDown={(e) => handleKeyDown(e, globalSearch)}
          className="input-box"
        />
        <br />
        <button className="search-btn" onClick={globalSearch} disabled={loading}>
          {loading ? "Searching..." : "Search"}
        </button>
      </div>

      {/* Entity Search */}
      <div className="search-card">
        <h2>Entity Search</h2>
        <label><strong>Field Name</strong></label>
        <br /><br />
        <select
          value={field}
          onChange={(e) => setField(e.target.value)}
          className="select-box"
        >
          <option value="">Select Field</option>
          {FIELD_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <br />
        <input
          type="text"
          placeholder="Enter search value..."
          value={entityValue}
          onChange={(e) => setEntityValue(e.target.value)}
          onKeyDown={(e) => handleKeyDown(e, entitySearch)}
          className="input-box"
        />
        <br />
        <button className="search-btn" onClick={entitySearch} disabled={loading}>
          {loading ? "Searching..." : "Search"}
        </button>
      </div>

      {/* Error Message */}
      {errorMsg && (
        <div className="error-banner">
          ⚠️ {errorMsg}
        </div>
      )}

      {/* Results */}
      {searched && !errorMsg && (
        <div className="results-section">
          <h2 className="results-title">
            Search Results{" "}
            <span className="results-count">({results.length} found)</span>
          </h2>

          {results.length === 0 ? (
            <p className="no-results">No records found</p>
          ) : (
            results.map((item, index) => (
              <div key={index} className="result-card">
                {Object.entries(item).map(([key, value]) => (
                  <p key={key}>
                    <strong>{formatKey(key)}:</strong>{" "}
                    {String(value)}
                  </p>
                ))}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export default App;
