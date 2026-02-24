/// <reference types="vite/client" />
/// <reference types="react" />
/// <reference types="react-dom" />

// Ensure TypeScript can resolve installed dependencies
declare module 'react' {
  export * from 'react/index';
}

declare module '@tanstack/react-query' {
  export * from '@tanstack/react-query';
}

declare module 'date-fns' {
  export * from 'date-fns';
}declare module 'lucide-react' {
  export * from 'lucide-react';
}

declare module 'sonner' {
  export * from 'sonner';
}

declare module 'react-router-dom' {
  export * from 'react-router-dom';
}
