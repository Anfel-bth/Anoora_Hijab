import { useRef } from "react";
import { Link, useNavigate } from "react-router-dom";

function Footer() {
  const navigate = useNavigate();

  // A ref keeps the click counter between renders without causing re-renders
  const clicks = useRef({ count: 0, timer: null });

  function handleSecretClick() {
    const c = clicks.current;
    c.count += 1;
    clearTimeout(c.timer);

    if (c.count >= 5) {
      c.count = 0;
      navigate("/admin/login");
      return;
    }
    // Reset the counter if the clicks stop for 2 seconds
    c.timer = setTimeout(() => {
      c.count = 0;
    }, 2000);
  }

  return (
    <footer className="mt-16 bg-canvas">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 md:flex-row">
        <div className="flex gap-2">
          <input
            type="email"
            placeholder="Your email"
            className="w-56 rounded-full border border-line bg-white px-4 py-2 text-sm outline-none focus:border-blush"
          />
          <button className="rounded-full bg-blush px-5 py-2 text-sm font-semibold">
            Subscribe
          </button>
        </div>

        <p className="text-sm text-muted">
          <span
            onClick={handleSecretClick}
            className="cursor-default select-none"
          >
            ©
          </span>{" "}
          Anóora ·{" "}
          <Link to="/shop" className="hover:text-berry">
            Shop
          </Link>{" "}
          ·{" "}
          <Link to="/about" className="hover:text-berry">
            About
          </Link>{" "}
          ·{" "}
          <Link to="/contact" className="hover:text-berry">
            Contact
          </Link>{" "}
          · WhatsApp
        </p>
      </div>
    </footer>
  );
}

export default Footer;
