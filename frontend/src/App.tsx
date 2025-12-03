import React, { useState, useEffect } from 'react';
import './App.css';

interface SampleQuestion {
  id: string;
  text: string;
  category: string;
}

interface QueryResponse {
  answer: string;
  sources: string[];
  confidence: number;
}

const API_BASE_URL = 'https://bdm2gpsjyj.execute-api.us-east-1.amazonaws.com/prod/api';

function App() {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [sources, setSources] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [sampleQuestions, setSampleQuestions] = useState<SampleQuestion[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchSampleQuestions();
  }, []);

  const fetchSampleQuestions = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/sample-questions`);
      const data = await response.json();
      setSampleQuestions(data.questions);
    } catch (err) {
      console.error('Error fetching sample questions:', err);
    }
  };

  const handleQuestionSelect = (selectedQuestion: string) => {
    setQuestion(selectedQuestion);
    setAnswer('');
    setSources([]);
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;

    setLoading(true);
    setError('');
    setAnswer('');
    setSources([]);

    try {
      const response = await fetch(`${API_BASE_URL}/query`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          question: question.trim(),
          sessionId: 'web-session-' + Date.now()
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data: QueryResponse = await response.json();
      setAnswer(data.answer);
      setSources(data.sources);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred while processing your question');
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>RAG Document Query System</h1>
        <p>Ask questions about SaaS Architecture Fundamentals</p>
      </header>

      <main className="App-main">
        <div className="container">
          <section className="sample-questions">
            <h2>Sample Questions</h2>
            <div className="questions-grid">
              {sampleQuestions.map((q) => (
                <button
                  key={q.id}
                  className="question-button"
                  onClick={() => handleQuestionSelect(q.text)}
                >
                  <span className="category">{q.category}</span>
                  <span className="question-text">{q.text}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="query-section">
            <form onSubmit={handleSubmit} className="query-form">
              <div className="input-group">
                <label htmlFor="question">Your Question:</label>
                <textarea
                  id="question"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Type your question here or select from sample questions above..."
                  rows={3}
                  disabled={loading}
                />
              </div>
              <button type="submit" disabled={loading || !question.trim()}>
                {loading ? 'Processing...' : 'Ask Question'}
              </button>
            </form>

            {error && (
              <div className="error-message">
                <h3>Error</h3>
                <p>{error}</p>
              </div>
            )}

            {answer && (
              <div className="answer-section">
                <h3>Answer</h3>
                <div className="answer-content">
                  {answer.split('\n').map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                </div>
                
                {sources.length > 0 && (
                  <div className="sources-section">
                    <h4>Sources</h4>
                    <ul>
                      {sources.map((source, index) => (
                        <li key={index}>{source}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

export default App;
