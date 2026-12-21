import styles from "./loading.module.css";

export default function Loading() {
  return (
    <div role="status" className={styles.stage}>
      <div className={styles.mark}>
        <svg
          width="76"
          height="78"
          viewBox="0 0 76 78"
          fill="none"
          aria-hidden="true"
        >
          <ellipse cx="38" cy="72" rx="21" ry="2.5" fill="#deded3" />
          <g className={styles.sprout}>
            <path
              d="M38 36Q39 24 29 17M38 30Q39 19 50 13"
              stroke="#406342"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <path
              d="M34 24C22 26 14 18 13 9C25 9 34 13 34 24Z"
              fill="#78905d"
            />
            <path
              d="M41 21C40 11 48 3 62 3C61 15 54 22 41 21Z"
              fill="#375d40"
            />
          </g>
          <circle cx="38" cy="49" r="19" fill="#ad7040" />
          <circle cx="38" cy="47" r="18" fill="#e7b579" />
          <g stroke="#b67944" strokeWidth="1.3">
            <ellipse cx="38" cy="47" rx="14" ry="13" />
            <ellipse cx="39" cy="46" rx="10" ry="9" />
          </g>
          <circle cx="39" cy="46" r="5" fill="#81522f" />
          <circle cx="39" cy="47" r="4" fill="#f5f4f2" />
        </svg>
        <span>Mộc Bàm</span>
        <small>Đang tải…</small>
      </div>
    </div>
  );
}
