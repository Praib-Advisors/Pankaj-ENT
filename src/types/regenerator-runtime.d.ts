// regenerator-runtime ships no types. fontkit's Hindi shaper needs this runtime object as a global (see src/lib/documents/pdf.ts).
declare module "regenerator-runtime" {
  const runtime: unknown;
  export default runtime;
}
