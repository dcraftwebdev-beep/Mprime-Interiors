import Page, { bodyClass } from '../components/pages/home';

export default Page;

export const getStaticProps = () => ({ props: { bodyClass } });
