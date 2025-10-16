const getReferralEmailContent = (name, positionText, jobLink) => {
  const subject = "Quick Question About a Role 🤝";

  const text = `Hey ${name} 👋,

Hope you're doing well!

I came across ${positionText || 'an opening'} and thought you might be the perfect person to reach out to.

I'm Aksh Walia, currently a Backend Intern at CRED, working with Java, Spring Boot, Kafka, and Redis on large-scale financial systems. Before this, I built an AI-powered analytics agent using FastAPI, LangChain, and Next.js during my summer internship at GEP.

${jobLink ? `I'm really interested in this role: ${jobLink}` : ''}

Would you be open to referring me or pointing me in the right direction? I've attached my resume for your reference.

A few quick links:
• GitHub: https://github.com/akshwalia
• Portfolio: https://akshwalia.live
• LinkedIn: https://linkedin.com/in/aksh-walia

I know referrals are a big ask, so no worries if it's not possible. Either way, I'd love to connect!

Thanks for your time,
Aksh Walia
Backend Intern @ CRED | B.Tech CSE, DTU
+91 7817900580 | akshwalia20@gmail.com`;

  return { subject, text, html: null };
};

module.exports = {
  getReferralEmailContent,
};

