import type * as React from "react";
import { Shimmer } from "@/components/ui/shimmer";
import { Ellipsis } from "@/components/ui/loader";

export function InactiveDemo() { return <p><Shimmer active={false}>The answer is ready</Shimmer></p>; }
export function ReducedMotionDemo() { return <p><Shimmer>Checking the deployment plan</Shimmer></p>; }
export function AngleDemo() { return <p><Shimmer angle={20}>Backfilling the search index</Shimmer></p>; }
export function ColorDemo() { return <p><Shimmer style={{ "--shimmer-highlight": "#378ADD" } as React.CSSProperties}>Reading 4 files</Shimmer></p>; }
export function GradientDemo() { return <p><Shimmer variant="gradient">Polishing the release notes</Shimmer></p>; }
export function CombinedDemo() { return <p><Shimmer>Generating response<Ellipsis /></Shimmer></p>; }
export default function ShimmerDemo() { return <p><Shimmer>Checking the deployment plan</Shimmer></p>; }
export function Thumbnail() { return <p><Shimmer>Reviewing results</Shimmer></p>; }
