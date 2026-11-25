"use client";

import * as React from "react";
import { Toast, type ToastPosition } from "@/components/ui/toast";

const PositionContext = React.createContext<{ position: ToastPosition; setPosition: (value: ToastPosition) => void } | null>(null);

export function useToastDemoPosition() {
  const context = React.useContext(PositionContext);
  if (!context) throw new Error("Toast demos require ToastDemoProvider.");
  return context;
}

export function ToastDemoProvider({ children }: { children: React.ReactNode }) {
  const [position, setPosition] = React.useState<ToastPosition>("bottom-right");
  const context = React.useMemo(() => ({ position, setPosition }), [position]);
  return <PositionContext.Provider value={context}>
    <Toast.Provider timeout={3500} limit={3}>
      {children}
      <Toast.Toaster position={position} maxVisible={5} />
    </Toast.Provider>
  </PositionContext.Provider>;
}
