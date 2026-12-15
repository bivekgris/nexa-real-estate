import Link from "next/link";
import styles from "./property-detail.module.css";

export default function PropertyNotFound() {
  return (
    <main id="main" className={`shell ${styles.missing}`}>
      <h1>Property unavailable</h1>
      <p>We couldn’t find a listing at this address.</p>
      <Link href="/#listings" className={styles.backLink}>
        <span aria-hidden="true">←</span> Back to properties
      </Link>
    </main>
  );
}
