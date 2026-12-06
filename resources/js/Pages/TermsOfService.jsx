import { Head } from '@inertiajs/react';
import Icon from '@/Components/Icon';
import PublicLayout from '@/Layouts/PublicLayout';
import { PRIVACY, TERMS, TERMS_UPDATED } from '@/terms';

function PolicySection({ section }) {
    return (
        <div className="rounded-3xl border border-black/15 bg-white p-5 shadow-sm sm:p-6">
            <h3 className="font-display mb-2 text-lg font-semibold text-[#1c1c1c]">{section.title}</h3>
            <ul className="space-y-1.5 pl-5">
                {section.items.map((item, i) => (
                    <li key={i} className="list-disc leading-relaxed text-[#333] marker:text-[#333]">{item}</li>
                ))}
            </ul>
        </div>
    );
}

export default function TermsOfService() {
    return (
        <>
            <Head title="Terms of Service - Happy Kid Arts and Tutorials" />

            <PublicLayout>
                <section className="bg-[#E4EDCE] px-4 py-12 text-center sm:px-6 md:py-16">
                    <h1 className="font-display text-3xl font-bold tracking-wide text-[#1c1c1c] md:text-4xl">Terms of Service</h1>
                    <p className="mt-3 text-[#3c3c3c]">Terms and Conditions and Privacy Notice</p>
                    <p className="mt-1 text-sm text-[#555]">Last updated {TERMS_UPDATED}</p>
                    <nav className="mt-6 flex flex-wrap justify-center gap-3" aria-label="On this page">
                        <a href="#terms" className="inline-flex items-center gap-2 rounded-full border border-black/80 bg-white px-4 py-2 text-sm font-semibold hover:bg-[#f5f5f5]">
                            <Icon name="clipboard" className="h-4 w-4" /> Terms and Conditions
                        </a>
                        <a href="#privacy" className="inline-flex items-center gap-2 rounded-full border border-black/80 bg-white px-4 py-2 text-sm font-semibold hover:bg-[#f5f5f5]">
                            <Icon name="shield" className="h-4 w-4" /> Privacy Notice
                        </a>
                    </nav>
                </section>

                <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 md:py-16">
                    <section id="terms">
                        <h2 className="font-display mb-6 text-2xl font-bold text-[#1c1c1c]">Terms and Conditions</h2>
                        <div className="space-y-4">
                            {TERMS.map((section) => <PolicySection key={section.title} section={section} />)}
                        </div>
                    </section>

                    <section id="privacy" className="mt-14">
                        <h2 className="font-display mb-6 text-2xl font-bold text-[#1c1c1c]">Privacy Notice</h2>
                        <div className="space-y-4">
                            {PRIVACY.map((section) => <PolicySection key={section.title} section={section} />)}
                        </div>
                    </section>
                </div>
            </PublicLayout>
        </>
    );
}
