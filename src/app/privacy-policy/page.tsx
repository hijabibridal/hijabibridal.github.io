import Link from 'next/link'

export default function PrivacyPolicy() {
  return (
    <div className="container mx-auto px-4 py-12 max-w-3xl">
      <h1 className="text-3xl font-bold mb-6">Privacy Policy</h1>
      <p className="mb-4 text-gray-600">
        Last Updated: {new Date().toLocaleDateString()}
      </p>

      <section className="mb-8">
        <h2 className="text-2xl font-semibold mb-4">1. Information We Collect</h2>
        <p className="mb-4">
          If you're a casual visitor, we don't collect any personal information from you. Nor do we use cookies and pixels to aid social media companies and other websites collect your personal browsing information. You might have given another company your permission to collect your information and they track you here, but we don't use tracking technology on our website. We suspect it's not ethical. We do use Google Analytics to track user session information in a non-personal manner, i.e., where you're coming from and how long you stay on a page. But we have no idea who you are, what your personal identifying information is and what your habits look like. We don't participate in tracking programs. 
        </p>
        <p>
          If you make a purchase from us, we only have the information you submit during checkout, excluding your payment information, which is securely encrypted by Paypal. We never see your payment information. We use the information you submit to ship your order and communicate with you about your order. One thing though, we ask for reviews after you receive your order. Once. If you email us your review, we'll post it under your name or initials, as you like.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-semibold mb-4">2. How We Use Your Information</h2>
        <p className="mb-4">
          We use the information you submit for customer support during shipping to answer your questions and once to solicit a review. If we decide to send promotional materials, we'll put a little checkbox in the the checkout process for your permission.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-semibold mb-4">3. Cookies</h2>
        <p className="mb-4">
          We don't use cookies. We use Google Analytics and it might set a cookie that tells us whether you are a repeat visitor. That cookie doesn't tell us anything about you, personally, only where you're coming from and what pages you visit. We don't use tracking to identify any person. We don't agree with the way cookies and tracking are used online, nor do we agree with online profiling. Even third-party review systems require cookies and collect customer info, if we let them. We don't. We ask for your review by email without sharing your info with review companies. It would benefit our marketing efforts if we did! But your info isn't a good trade-off.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-semibold mb-4">4. Third-Party Services</h2>
        <p className="mb-4">
          We send the information you submit to the warehouse that ships your order so they can ship it. Paypal takes your payment information securely without sharing it, not even with us. Amazon and affiliate platforms used by other websites tell us your first name and your city if you make a purchase through them. That's their policy. I don't find it necessary. I have no use for that information.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-semibold mb-4">5. Data Retention</h2>
        <p>
          We retain the information you submit only for as long as necessary to fulfill the purposes outlined in this policy. You can view or request removal of your personal data by contacting us directly.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-semibold mb-4">6. Your Rights</h2>
        <p>
          You have the right to:
        </p>
        <ul className="list-disc pl-6 mb-4">
          <li className="mb-2">Access the personal information you submitted</li>
          <li className="mb-2">Request correction or deletion of your data</li>
          <li className="mb-2">Withdraw consent to marketing communications.</li>
        </ul>
        <p>
          To exercise any of these rights, please contact us at bridalhijabi@gmail.com.
        </p>
      </section>

      <section>
        <h2 className="text-2xl font-semibold mb-4">7. Policy Updates</h2>
        <p>
          This privacy policy may be updated periodically. The “Last Updated” date at the top reflects the most recent changes. We recommend reviewing this page from time to time to stay informed about how we handle your information. Thanks for reading. Love and respect to you. -Hijabi Bridal
        </p>
      </section>
    </div>
  )
}
