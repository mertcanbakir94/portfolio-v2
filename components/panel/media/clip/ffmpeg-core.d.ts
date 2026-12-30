/* The part of @ffmpeg/core this project uses; the package ships no types. */
declare module "@ffmpeg/core" {
  interface FfmpegCore {
    /** Exit code of the last run; 0 is success. */
    ret: number;
    exec: (...args: string[]) => number;
    reset: () => void;
    setLogger: (listener: (entry: { type: string; message: string }) => void) => void;
    setProgress: (listener: (entry: { progress: number; time: number }) => void) => void;
    /** Milliseconds; -1 for no limit. */
    setTimeout: (milliseconds: number) => void;
    FS: {
      writeFile: (path: string, data: Uint8Array) => void;
      readFile: (path: string) => Uint8Array<ArrayBuffer>;
    };
  }
  export default function createCore(options: {
    /** Where the .wasm file is, as "#" and base64 of `{ "wasmURL": … }`: the core looks nowhere else. */
    mainScriptUrlOrBlob: string;
  }): Promise<FfmpegCore>;
}
