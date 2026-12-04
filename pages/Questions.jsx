import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import styles from '../css-modules/QuestionsPageStyles/Questions.module.css';

const Questions = () => {
  const [response, setResponse] = useState(null);
  const [selection, setSelection] = useState(null);
  const [questionNo, setQuestionNo] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const [score, setScore] = useState({
    Leader: 0, Chaotic: 0, Loner: 0, Sassy: 0, Loyal: 0, Strategist: 0,
    Rebellious: 0, Empath: 0, Aggressive: 0, Optimist: 0, Vengeful: 0,
    Goofy: 0, Caretaker: 0, Mystic: 0
  });

  const generateQuestions = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetch('https://marvelmagikbackend.onrender.com/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      const json = await data.json();
      if (!data.ok) {
        throw new Error(json.error || `Question request failed (${data.status})`);
      }
      if (typeof json.reply !== "string") {
        throw new Error("The question service returned an unexpected response.");
      }

      const clean = json.reply.replace(/```json|\```/g, '').trim();
      const parsed = JSON.parse(clean);
      if (!parsed.question || !Array.isArray(parsed.options) || parsed.options.length !== 4) {
        throw new Error("The question service returned an invalid question.");
      }
      setResponse(parsed);
    } catch (err) {
      console.error("Question generation failed:", err);
      setError(err.message || "Unable to load questions. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const calcPoints = (traits) => {
    setScore((current) => {
      const updated = { ...current };
      for (const trait in traits) {
        if (Object.prototype.hasOwnProperty.call(updated, trait)) {
          updated[trait] += traits[trait];
        }
      }
      return updated;
    });
  };

  useEffect(() => {
    generateQuestions();
    setQuestionNo(1);
  }, []);

  const calculateTotalPoints = (finalScore) => {
    const characterPoints = {
      CaptainAmerica: finalScore.Leader, Loki: finalScore.Chaotic,
      WinterSoldier: finalScore.Loner, IronMan: finalScore.Sassy,
      SpiderMan: finalScore.Loyal, DoctorStrange: finalScore.Strategist,
      Deadpool: finalScore.Rebellious, WandaMaximoff: finalScore.Empath,
      Wolverine: finalScore.Aggressive, AntMan: finalScore.Optimist,
      Killmonger: finalScore.Vengeful, StarLord: finalScore.Goofy,
      AuntMay: finalScore.Caretaker, MoonKnight: finalScore.Mystic
    };

    const totalPoints = Object.values(characterPoints).reduce((acc, val) => acc + val, 0);
    if (totalPoints === 0) return;
    const characterPercentages = {};
    for (const char in characterPoints) {
      characterPercentages[char] = Math.round((characterPoints[char] / totalPoints) * 100);
    }
    const mainChar = Object.keys(characterPercentages).reduce((a, b) =>
      characterPercentages[a] > characterPercentages[b] ? a : b
    );
    navigate('/results', { state: { mainChar, characterPercentages } });
  };

  const handleNext = async () => {
    if (!selection) return;
    const nextScore = { ...score };
    for (const trait in selection.traits) {
      if (Object.prototype.hasOwnProperty.call(nextScore, trait)) {
        nextScore[trait] += selection.traits[trait];
      }
    }

    if (questionNo >= 10) {
      setScore(nextScore);
      calculateTotalPoints(nextScore);
      return;
    }

    setScore(nextScore);
    setQuestionNo((current) => current + 1);
    setSelection(null);
    await generateQuestions();
  };

  return (
    <div className={styles.main}>
      <div className={styles.icon}>
        <img className={styles.spidey} src="/assets/spidey.png" alt="Spider-Man" />
      </div>

      {loading && !response ? (
        <div>Summoning Nexus Oracle..</div>
      ) : error && !response ? (
        <div role="alert">
          <p>{error}</p>
          <button onClick={generateQuestions} className={styles.next}>Try again</button>
        </div>
      ) : response && response.options ? (
        <div className={styles.card}>
          <div className={styles.question}>{response.question}</div>
          <div className={styles.options}>
            {response.options.map((option, index) => (
              <label className={styles.option} key={index}>
                <input
                  type="radio"
                  name="personalityOption"
                  value={option.label}
                  checked={selection?.label === option.label}
                  onChange={() => setSelection(option)}
                  className={styles.label}
                />
                {option.label}
              </label>
            ))}
          </div>
          {error && <p role="alert">{error}</p>}
          <button onClick={handleNext} className={styles.next} disabled={loading}>
            {loading ? "Loading..." : "Next"}
          </button>
        </div>
      ) : (
        <div role="alert">
          {error || "Unable to load a question."}
          <button onClick={generateQuestions} className={styles.next}>Try again</button>
        </div>
      )}
    </div>
  );
};

export default Questions;
