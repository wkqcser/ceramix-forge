declare module '@jscad/stl-serializer' {
  export function serialize(options: { binary?: boolean }, ...objects: unknown[]): BlobPart[];
  export const mimeType: string;
}
