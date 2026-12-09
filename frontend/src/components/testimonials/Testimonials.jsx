import React from "react";
import { motion } from "framer-motion";

const testimonials = [
  {
    quote:
      "EduHub made it much easier for our team to manage courses and keep students informed. The interface is clear and the workflow is straightforward.",
    name: "Sarah Johnson",
    title: "Program Coordinator",
  },
  {
    quote:
      "The dashboards give teachers and admins the information they need without extra noise. It has helped us stay organized.",
    name: "Michael Chen",
    title: "Faculty Lead",
  },
  {
    quote:
      "Assignments, announcements, and enrollments are finally in one place. Our staff adopted it quickly.",
    name: "Emily Rodriguez",
    title: "Operations Manager",
  },
];

const Testimonials = () => {
  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8 bg-white border-b border-slate-200" id="testimonials">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          viewport={{ once: true }}
          className="max-w-2xl mb-12"
        >
          <p className="text-sm font-semibold tracking-wide text-slate-500 uppercase">Testimonials</p>
          <h2 className="mt-3 text-3xl md:text-4xl font-bold tracking-tight text-slate-900">
            Trusted by education teams.
          </h2>
          <p className="mt-4 text-lg text-slate-600">
            A simple platform that supports real academic workflows.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonials.map((item, index) => (
            <motion.div
              key={item.name}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: index * 0.05 }}
              viewport={{ once: true }}
              className="bg-slate-50 border border-slate-200 rounded-xl p-6"
            >
              <p className="text-slate-700 leading-relaxed">"{item.quote}"</p>
              <div className="mt-6 pt-4 border-t border-slate-200">
                <p className="font-semibold text-slate-900">{item.name}</p>
                <p className="text-sm text-slate-500 mt-1">{item.title}</p>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-12">
          {[
            { number: "10k+", label: "Learners supported" },
            { number: "500+", label: "Courses managed" },
            { number: "3", label: "Role-based dashboards" },
            { number: "24/7", label: "Platform access" },
          ].map((stat) => (
            <div key={stat.label} className="border border-slate-200 rounded-xl p-5 bg-white">
              <p className="text-2xl font-bold text-slate-900">{stat.number}</p>
              <p className="text-sm text-slate-500 mt-1">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Testimonials;
