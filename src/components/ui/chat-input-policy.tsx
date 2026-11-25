"use client";

import * as React from "react";

/** Internal composition policy. No transport or application state lives here. */
export const ChatInputPolicyContext = React.createContext<{
  blocked: boolean;
  descriptionId?: string;
}>({ blocked: false });
