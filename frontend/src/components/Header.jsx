import { Link } from 'react-router-dom';
import { useWallet } from '../hooks/useWallet';
import './Header.css';

function Header() {
  const { account, connectWallet } = useWallet();

  return (
    <header className="header">
      <div className="header-content">
        <Link to="/" className="logo">
          <span className="logo-icon">🗳️</span>
          <span className="logo-text">OpenPoll</span>
        </Link>
        <nav className="nav">
          <Link to="/" className="nav-link">Polls</Link>
          <Link to="/create" className="nav-link">Create Poll</Link>
          {account ? (
            <div className="wallet-address">
              {account.slice(0, 6)}...{account.slice(-4)}
            </div>
          ) : (
            <button onClick={connectWallet} className="btn-primary">
              Connect Wallet
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}

export default Header;

