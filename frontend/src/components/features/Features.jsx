import React from "react";
import { motion } from "framer-motion";
import { BarChart3, BookOpen, ClipboardCheck, MessageSquare, Shield, Users } from "lucide-react";

const features = [
  {
    title: "Course management",
    description: "Create, organize, and publish courses with structured content and clear enrollment flows.",
    icon: BookOpen,
  },
  {
    title: "Assignments & grading",
    description: "Manage assignments, submissions, and evaluation in one consistent workflow.",
    icon: ClipboardCheck,
  },
  {
    title: "Progress tracking",
    description: "Monitor learner progress and completion with straightforward dashboards and reports.",
    icon: BarChart3,
  },
  {
    title: "Communication",
    description: "Share announcements and keep students, teachers, and admins aligned.",
    icon: MessageSquare,
  },
  {
    title: "Role-based access",
    description: "Separate experiences for students, teachers, and administrators with secure access control.",
    icon: Shield,
  },
  {
    title: "People management",
    description: "Manage users, enrollments, and academic operations from a central system.",
    icon: Users,
  },
];

const Features = () => {
  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8 bg-slate-50 border-b border-slate-200">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          viewport={{ once: true }}
          className="max-w-2xl mb-12"
        >
          <p className="text-sm font-semibold tracking-wide text-slate-500 uppercase">Features</p>
          <h2 className="mt-3 text-3xl md:text-4xl font-bold tracking-tight text-slate-900">
            Built for everyday academic operations.
          </h2>
          <p className="mt-4 text-lg text-slate-600">
            Practical tools that help institutions run learning programs without clutter.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: index * 0.04 }}
              viewport={{ once: true }}
              className="bg-white border border-slate-200 rounded-xl p-6"
            >
              <div className="h-10 w-10 rounded-lg bg-slate-900 text-white flex items-center justify-center">
                <feature.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-slate-900">{feature.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Features;