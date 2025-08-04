
import styles from "./page.module.css";
import TypeformWithPDF from "../components/TypeformWithPDF";

export default function Home() {
  return (
    <div style={{ background: 'linear-gradient(to bottom,rgb(30, 8, 48) 0%,rgb(47, 9, 83), rgb(0, 1, 5) 100%)' }}>
      <h1 style={{ textAlign: 'center', marginBottom: '20px', color:'white'}}>
        Complete the Form to Generate PDF
      </h1>
      <TypeformWithPDF />
    </div>
  );
}
