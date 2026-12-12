import { Printer } from 'lucide-react';
import { Button } from '@/ui';
import { copy } from './copy';

/** Opens the browser's print dialog; the shared print rules print only the document that is open. */
export function PrintButton() {
  return (
    <div className="flex justify-end">
      <Button variant="ghost" iconLeft={<Printer aria-hidden="true" size={18} />} onClick={() => window.print()}>
        {copy.print}
      </Button>
    </div>
  );
}
