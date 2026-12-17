import type { CSSProperties } from "react";
import styles from "./ProblemBoard.module.css";

export function BoardPlate() {
  return <div className={styles.plate} aria-hidden="true">
    {Array.from({ length: 14 }, (_, layer) => <i key={layer} className={styles.plateLine} style={{ "--layer": layer } as CSSProperties}/>)}
  </div>;
}
