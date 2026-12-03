/// <reference types="vite/client" />

declare module 'virtual:nw-stories' {
  const manifest: import('./registry/stories').StoryManifest[];
  export default manifest;
}
