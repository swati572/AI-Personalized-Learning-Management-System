
const express = require("express");

const router = express.Router();

const OLLAMA_URL = "http://127.0.0.1:11434/api/chat";
const MODEL = "qwen2.5:0.5b";

// ========================================
// NORMALIZE QUESTION
// ========================================
function normalizeQuestion(question) {
  return question
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

// ========================================
// VALIDATE QUESTIONS
// ========================================
function validateQuestions(questions) {
  if (!Array.isArray(questions)) {
    return [];
  }

  return questions
    .filter((q) => q && typeof q === "object")
    .map((q) => {
      if (
        typeof q.question !== "string" ||
        q.question.trim().length < 10
      ) {
        return null;
      }

      if (!Array.isArray(q.options) || q.options.length !== 4) {
        return null;
      }

      const options = q.options.map((option) =>
        String(option).trim()
      );

      if (options.some((option) => !option)) {
        return null;
      }

      const uniqueOptions = new Set(
        options.map((option) => option.toLowerCase())
      );

      if (uniqueOptions.size !== 4) {
        return null;
      }

      let answer = q.answer ?? q.answerIndex;

      if (typeof answer === "string") {
        const cleanAnswer = answer.trim();

        if (/^[0-3]$/.test(cleanAnswer)) {
          answer = Number(cleanAnswer);
        } else if (/^[A-D]$/i.test(cleanAnswer)) {
          answer =
            cleanAnswer.toUpperCase().charCodeAt(0) - 65;
        } else {
          answer = options.findIndex(
            (option) =>
              option.toLowerCase() === cleanAnswer.toLowerCase()
          );
        }
      }

      if (
        !Number.isInteger(answer) ||
        answer < 0 ||
        answer > 3
      ) {
        return null;
      }

      return {
        question: q.question.trim(),
        options,
        answer,
        explanation:
          typeof q.explanation === "string" &&
          q.explanation.trim()
            ? q.explanation.trim()
            : `The correct answer is ${options[answer]}.`
      };
    })
    .filter(Boolean);
}

// ========================================
// REMOVE DUPLICATE QUESTIONS
// ========================================
function removeDuplicates(
  questions,
  existingQuestions = new Set()
) {
  const uniqueQuestions = [];

  for (const question of questions) {
    const key = normalizeQuestion(question.question);

    if (!key || existingQuestions.has(key)) {
      continue;
    }

    existingQuestions.add(key);
    uniqueQuestions.push(question);
  }

  return uniqueQuestions;
}

// ========================================
// BACKUP QUESTION BANK
// ========================================
const FALLBACK_QUESTIONS = {
  java: [
    {
      question: "Which keyword is used to create a class in Java?",
      options: ["class", "define", "struct", "object"],
      answer: 0,
      explanation: "The class keyword is used to declare a class in Java."
    },
    {
      question: "Which method is the entry point of a Java application?",
      options: ["start()", "main()", "run()", "execute()"],
      answer: 1,
      explanation: "The main method is the entry point of a Java application."
    },
    {
      question: "Which keyword is used to inherit a class in Java?",
      options: ["implements", "inherits", "extends", "super"],
      answer: 2,
      explanation: "The extends keyword is used for class inheritance."
    },
    {
      question: "Which data type stores true or false values in Java?",
      options: ["int", "String", "char", "boolean"],
      answer: 3,
      explanation: "The boolean data type stores true or false."
    },
    {
      question: "Which loop executes its body at least once in Java?",
      options: ["for", "while", "do-while", "enhanced for"],
      answer: 2,
      explanation: "A do-while loop checks its condition after executing the body."
    },
    {
      question: "Which keyword stops a loop immediately in Java?",
      options: ["stop", "break", "exit", "return"],
      answer: 1,
      explanation: "The break keyword immediately terminates the loop."
    },
    {
      question: "Which operator is used to compare two values for equality in Java?",
      options: ["=", "==", "!=", "&&"],
      answer: 1,
      explanation: "The == operator checks whether two values are equal."
    },
    {
      question: "Which keyword creates an object in Java?",
      options: ["class", "this", "new", "create"],
      answer: 2,
      explanation: "The new keyword creates an object in Java."
    }
  ],

  python: [
    {
      question: "Which keyword is used to define a function in Python?",
      options: ["function", "define", "def", "fun"],
      answer: 2,
      explanation: "The def keyword defines a function in Python."
    },
    {
      question: "Which symbol is used for comments in Python?",
      options: ["//", "#", "/*", "--"],
      answer: 1,
      explanation: "The hash symbol starts a single-line comment in Python."
    },
    {
      question: "Which data type stores True or False in Python?",
      options: ["int", "str", "list", "bool"],
      answer: 3,
      explanation: "The bool data type stores True or False."
    },
    {
      question: "Which function displays output in Python?",
      options: ["print()", "show()", "display()", "write()"],
      answer: 0,
      explanation: "The print() function displays output in Python."
    },
    {
      question: "Which keyword repeats a block while a condition is true?",
      options: ["repeat", "loop", "while", "again"],
      answer: 2,
      explanation: "The while keyword creates a condition-controlled loop."
    },
    {
      question: "Which collection stores ordered and changeable items in Python?",
      options: ["tuple", "list", "set", "frozenset"],
      answer: 1,
      explanation: "A list is ordered and mutable in Python."
    },
    {
      question: "Which function returns the number of items in a Python list?",
      options: ["count()", "size()", "length()", "len()"],
      answer: 3,
      explanation: "The len() function returns the number of items."
    },
    {
      question: "Which operator is used for exponentiation in Python?",
      options: ["^", "**", "//", "%%"],
      answer: 1,
      explanation: "The ** operator performs exponentiation in Python."
    }
  ]
};

// ========================================
// CALL OLLAMA
// ========================================
async function generateQuestions(prompt) {
  const response = await fetch(OLLAMA_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        {
          role: "system",
          content: `
You are a professional educational quiz generator.

Generate accurate educational multiple-choice questions.
Follow the requested topic exactly.
Return only valid JSON.
Do not add markdown or extra text.
          `
        },
        {
          role: "user",
          content: prompt
        }
      ],
      format: "json",
      stream: false,
      options: {
        temperature: 0.3,
        top_p: 0.9,
        num_predict: 700
      }
    })
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error || "Ollama generation failed."
    );
  }

  if (
    !data.message ||
    typeof data.message.content !== "string"
  ) {
    throw new Error("Ollama returned an empty response.");
  }

  let quizData;

  try {
    quizData = JSON.parse(data.message.content);
  } catch {
    throw new Error("AI returned invalid JSON.");
  }

  const questions = Array.isArray(quizData.questions)
    ? quizData.questions
    : quizData.question
      ? [quizData]
      : [];

  return validateQuestions(questions);
}

// ========================================
// AI ASSISTANT CHAT
// ========================================
router.post("/chat", async (req, res) => {
  try {
    const { message } = req.body;

    if (
      !message ||
      typeof message !== "string" ||
      !message.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a question."
      });
    }

    const response = await fetch(OLLAMA_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          {
            role: "system",
            content:
              "You are SmartLearn AI, a friendly educational assistant. Explain programming and technology topics in simple language with examples."
          },
          {
            role: "user",
            content: message
          }
        ],
        stream: false
      })
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(500).json({
        success: false,
        message:
          data.error ||
          "Ollama could not generate a response."
      });
    }

    return res.json({
      success: true,
      reply: data.message.content
    });

  } catch (error) {
    console.error("AI Chat Error:", error.message);

    return res.status(500).json({
      success: false,
      message:
        "Unable to connect to Ollama. Please check whether Ollama is running."
    });
  }
});

// ========================================
// AI QUIZ GENERATOR
// ========================================
router.post("/quiz", async (req, res) => {
  try {
    const { topic, number = 5 } = req.body;

    if (
      !topic ||
      typeof topic !== "string" ||
      !topic.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a quiz topic."
      });
    }

    const requestedNumber = Number(number);

    if (
      !Number.isInteger(requestedNumber) ||
      requestedNumber < 1 ||
      requestedNumber > 10
    ) {
      return res.status(400).json({
        success: false,
        message: "Please select between 1 and 10 questions."
      });
    }

    const questionCount = requestedNumber;
    const cleanTopic = topic.trim();

    const allQuestions = [];
    const existingQuestions = new Set();

    // Generate one question per attempt.
    const maxAttempts = questionCount * 3;

    for (
      let attempt = 1;
      attempt <= maxAttempts &&
      allQuestions.length < questionCount;
      attempt++
    ) {
      const previousQuestions =
        allQuestions.length > 0
          ? allQuestions
              .map((q, index) => `${index + 1}. ${q.question}`)
              .join("\n")
          : "None";

      const prompt = `
Create exactly ONE new multiple-choice question.

TOPIC: ${cleanTopic}

RULES:
1. Stay strictly within the given topic.
2. If the topic is Java, use Java syntax only.
3. If the topic is Python, use Python syntax only.
4. Write a clear and factually correct question.
5. Provide exactly FOUR different options.
6. Only ONE option must be correct.
7. The answer must be a number: 0, 1, 2, or 3.
8. Answer 0 means the first option.
9. Answer 1 means the second option.
10. Answer 2 means the third option.
11. Answer 3 means the fourth option.
12. Provide a short explanation.
13. Do not repeat previous questions.
14. Return only valid JSON.

PREVIOUS QUESTIONS:
${previousQuestions}

Use exactly this JSON structure:

{
  "questions": [
    {
      "question": "Write one question here?",
      "options": [
        "Option A",
        "Option B",
        "Option C",
        "Option D"
      ],
      "answer": 0,
      "explanation": "Explain the correct answer."
    }
  ]
}
`;

      try {
        console.log(
          `Quiz attempt ${attempt}: ${allQuestions.length}/${questionCount} questions generated`
        );

        const generated = await generateQuestions(prompt);

        const uniqueQuestions = removeDuplicates(
          generated,
          existingQuestions
        );

        if (uniqueQuestions.length > 0) {
          allQuestions.push(uniqueQuestions[0]);
        }

        console.log(
          `Quiz progress: ${allQuestions.length}/${questionCount}`
        );

      } catch (error) {
        console.error(
          `Quiz attempt ${attempt} failed:`,
          error.message
        );
      }
    }

    // ========================================
    // ADD BACKUP QUESTIONS IF REQUIRED
    // ========================================
    if (allQuestions.length < questionCount) {
      const topicLower = cleanTopic.toLowerCase();

      let fallback = [];

      if (topicLower.includes("java")) {
        fallback = FALLBACK_QUESTIONS.java;
      } else if (topicLower.includes("python")) {
        fallback = FALLBACK_QUESTIONS.python;
      }

      const availableFallback = fallback.filter(
        (question) =>
          !existingQuestions.has(
            normalizeQuestion(question.question)
          )
      );

      const needed = questionCount - allQuestions.length;

      const backupQuestions = availableFallback.slice(
        0,
        needed
      );

      const validatedBackup = validateQuestions(backupQuestions);

      const uniqueBackup = removeDuplicates(
        validatedBackup,
        existingQuestions
      );

      allQuestions.push(...uniqueBackup);

      console.log(
        `Backup questions added: ${uniqueBackup.length}`
      );
    }

    // ========================================
    // FINAL RESPONSE
    // ========================================
    if (allQuestions.length < questionCount) {
      return res.status(400).json({
        success: false,
        message:
          `Only ${allQuestions.length} questions are available for this topic. Try Java or Python, or choose fewer questions.`
      });
    }

    console.log(
      `Quiz completed successfully: ${allQuestions.length}/${questionCount}`
    );

    return res.json({
      success: true,
      questions: allQuestions.slice(0, questionCount)
    });

  } catch (error) {
    console.error("AI Quiz Error:", error.message);

    return res.status(500).json({
      success: false,
      message:
        "Unable to generate the quiz. Please check whether Ollama is running."
    });
  }
});

module.exports = router;
