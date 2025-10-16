const getEmailContent = (name, positionText, jobLink) => {
  const subject = "Let's Build Something Great Together 🚀";

  // Plain text email with emphasis using formatting
  const text = `Hey ${name} 👋,

You probably get a flood of "I'm passionate about building" emails — I'll skip the clichés.

I'm Aksh Walia, a Backend Intern at CRED and a B.Tech Computer Science student at Delhi Technological University. I turn messy requirements and ambiguous APIs into clean, scalable systems that ship. At CRED, I've been building and optimizing microservices using *Java, Spring Boot, Kafka, Redis, and MySQL* to support large-scale financial systems.

Before this, I led the development of an AI-powered analytics agent that converts natural language into SQL queries and intelligent, database-aware visualizations — combining *FastAPI, LangChain, and Next.js* to create a fully end-to-end intelligent system.

${positionText ? `When I came across the ${positionText}, my first thought was:
"This is exactly where I want to push my limits."` : 'I\'m actively looking for opportunities where I can push my limits and build scalable systems.'}

${jobLink ? `Role I'm interested in: ${jobLink}` : ''}

A few links to show what I mean:
• GitHub: https://github.com/akshwalia
• Portfolio: https://akshwalia.dev
• LinkedIn: https://linkedin.com/in/aksh-walia

Would love to chat about how I could contribute to your team's next wave of scalable and intelligent backend systems.
If not, no worries — this email will now self-destruct 💣

Cheers,
Aksh Walia
Backend Intern @ CRED | B.Tech CSE, Delhi Technological University
+91 7817900580 | akshwalia20@gmail.com`;

  return { subject, text, html: null };
};

module.exports = {
  getEmailContent,
};

