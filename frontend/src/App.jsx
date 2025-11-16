import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Header from './components/Header';
import HomePage from './pages/HomePage';
import CreatePollPage from './pages/CreatePollPage';
import PollPage from './pages/PollPage';
import AuditPage from './pages/AuditPage';
import './App.css';

function App() {
  return (
    <Router>
      <div className="app">
        <Header />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/create" element={<CreatePollPage />} />
            <Route path="/poll/:pollAddress" element={<PollPage />} />
            <Route path="/audit/:pollAddress" element={<AuditPage />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;

