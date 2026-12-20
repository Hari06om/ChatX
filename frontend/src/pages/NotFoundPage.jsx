import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import EmptyState from '../components/common/EmptyState';

export default function NotFoundPage() {
  return (
    <div className="flex h-full items-center justify-center bg-base-200">
      <EmptyState icon={Compass} title="Page not found" message="The page you're looking for doesn't exist." action={<Link to="/" className="btn btn-primary btn-sm">Go home</Link>} />
    </div>
  );
}
