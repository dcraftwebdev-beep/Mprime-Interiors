// Welcome: the home page with the Welcome gate in front of it (public/assets/scripts/welcome-gate.js). The gate is the
// loader and the welcome at once; Enter slides it away over the home scene that loaded behind it, with no page load.
import Page, { bodyClass } from '../components/pages/home';

export default Page;

export const getStaticProps = () => ({ props: { bodyClass } });
