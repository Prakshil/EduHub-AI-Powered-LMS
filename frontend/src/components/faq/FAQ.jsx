import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown } from "lucide-react";

const faqs = [
  {
    question: "How is EduHub secured?",
    answer:
      "EduHub uses Clerk for authentication and role-based access control. Application data is protected through backend authorization checks and standard secure deployment practices.",
  },
  {
    question: "Who can use EduHub?",
    answer:
      "EduHub supports three roles: students, teachers, and administrators. Each role gets a dashboard and permissions appropriate to their responsibilities.",
  },
  {
    question: "What can teachers and admins manage?",
    answer:
      "Teachers can manage courses, assignments, and course-related workflows. Admins can manage users, courses, announcements, and overall platform operations.",
  },
  {
    question: "Does EduHub support course enrollment and assignments?",
    answer:
      "Yes. Students can browse and enroll in courses, view assignments, and track their learning activity from their dashboard.",
  },
  {
    question: "Can EduHub be customized for an institution?",
    answer:
      "Yes. The platform can be extended with additional workflows, integrations, and branding based on institutional requirements.",
  },
];

const FAQ = () => {
  const [activeIndex, setActiveIndex] = useState(0);

  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8 bg-white" id="faq">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          viewport={{ once: true }}
          className="max-w-2xl mb-12"
        >
          <p className="text-sm font-semibold tracking-wide text-slate-500 uppercase">FAQ</p>
          <h2 className="mt-3 text-3xl md:text-4xl font-bold tracking-tight text-slate-900">
            Common questions.
          </h2>
          <p className="mt-4 text-lg text-slate-600">
            Clear answers about how EduHub works.
          </p>
        </motion.div>

        <div className="space-y-3">
          {faqs.map((faq, index) => {
            const isOpen = activeIndex === index;
            return (
              <motion.div
                key={faq.question}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.03 }}
                viewport={{ once: true }}
                className="border border-slate-200 rounded-xl bg-white overflow-hidden"
              >
                <button
                  onClick={() => setActiveIndex(isOpen ? null : index)}
                  className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-slate-50 transition-colors"
                  aria-expanded={isOpen}
                >
                  <span className="text-base font-medium text-slate-900 pr-6">{faq.question}</span>
                  <ChevronDown
                    className={`h-5 w-5 text-slate-500 flex-shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 pb-5 text-sm leading-relaxed text-slate-600 border-t border-slate-100 pt-4">
                        {faq.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>

        <div className="mt-10 border border-slate-200 rounded-xl p-6 bg-slate-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Need more information?</h3>
            <p className="text-sm text-slate-600 mt-1">Reach out and we’ll help you evaluate EduHub for your team.</p>
          </div>
          <a
            href="mailto:support@eduhub.com"
            className="inline-flex items-center justify-center rounded-md bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition-colors"
          >
            Contact support
          </a>
        </div>
      </div>
    </section>
  );
};

export default FAQ;
