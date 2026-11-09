import type {ReactNode} from "react";

declare global {
  namespace JSX {
    interface IntrinsicElements {
      "drag-scroll": {dragging: boolean; children?: ReactNode};
    }
  }
}
