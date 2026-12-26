import { Link } from 'react-router-dom';
import useDocTitle from '../hooks/useDocTitle';

const NotFoundPage = () => {
  useDocTitle('Page not found');

  return (
    <div className="min-h-screen px-5 py-10">
      <div className="page-hero mx-auto mt-20 max-w-lg p-8 text-center">
        <p className="page-kicker">404</p>
        <h2 className="page-title">Page not found</h2>
        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-600">This address does not exist, or the page has moved.</p>
        <Link className="btn-primary mt-6" to="/">Go Home</Link>
      </div>
    </div>
  );
};

export default NotFoundPage;
