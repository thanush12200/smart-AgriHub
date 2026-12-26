import { Link } from 'react-router-dom';
import { deleteEverything } from '../demo/deleteEverything';

const SOURCE = 'https://github.com/thanush12200/smart-AgriHub';

export const PrivacyNote = () =>
  'What you enter stays on this device; only the name of your town goes to Open-Meteo, to get the weather.';

export const FullVersion = ({ children = 'full version' }) => (
  <a className="font-semibold underline" href={SOURCE} rel="noreferrer" target="_blank">{children}</a>
);

export const DeleteButton = ({ className = 'btn-danger' }) => (
  <button className={className} type="button" onClick={deleteEverything}>Delete everything I entered</button>
);

export default function DemoFooter() {
  return (
    <footer
      className="mt-10 flex flex-col gap-4 pt-5 text-xs leading-5 md:flex-row md:items-center md:justify-between"
      style={{ borderTop: '1px solid var(--border-light)', color: 'var(--text-secondary)' }}
    >
      <p className="max-w-2xl">
        <PrivacyNote /> The models learned from generated example data, so please do not base real farming decisions on them:{' '}
        <Link className="font-semibold underline" to="/system-eval">how they were tested</Link>. The <FullVersion /> with
        accounts and a server is on GitHub.
      </p>
      <DeleteButton className="btn-danger shrink-0" />
    </footer>
  );
}
