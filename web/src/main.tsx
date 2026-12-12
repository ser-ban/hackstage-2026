import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { APP_NAME } from '@shared/constants';
import '@fontsource-variable/mona-sans/wdth.css';
import './styles/tokens.css';
import { Providers } from './app/providers';
import { router } from './app/router';

document.title = APP_NAME;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Providers>
      <RouterProvider router={router} />
    </Providers>
  </StrictMode>,
);
