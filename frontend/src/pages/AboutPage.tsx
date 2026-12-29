const INTERESTS = [
  'Embedded Systems', 'ESP32 / ESP32-S3', 'Arduino', 'Voice-enabled Hardware',
  'Robotics', 'Circuit Design', 'Sensor and Display Integration', 'Automation',
];

export function AboutPage() {
  return (
    <section className="max-w-4xl mx-auto px-6 py-16">
      <h1 className="text-4xl font-semibold text-white">About Debargha Pal</h1>
      <p className="mt-6 text-slate-300 leading-8">
        I’m Debargha Pal, the builder behind Lab of Dev—an electronics and embedded-systems showcase
        focused on practical prototypes, voice-enabled hardware, and clean circuit design. My work
        spans ESP32 and ESP32-S3 builds (including Jarvis, F.R.I.D.A.Y DeskHub, and the wearable
        Repulser X glove prop), BW16 portable units, display/sensor integration, and multi-channel
        relay automation. Alongside hardware prototyping, I balance science studies and document build
        logs for creators and fellow tinkerers.
      </p>
      <h2 className="mt-12 text-xl font-medium text-cyan-300">Areas of Interest</h2>
      <div className="mt-4 flex flex-wrap gap-2.5">
        {INTERESTS.map((tag) => (
          <span key={tag} className="glass-panel px-3.5 py-1.5 rounded-full text-sm text-slate-200">{tag}</span>
        ))}
      </div>
    </section>
  );
}
