import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { UsersGridDemo } from './demo/UsersGridDemo';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <UsersGridDemo />
  </StrictMode>,
);
