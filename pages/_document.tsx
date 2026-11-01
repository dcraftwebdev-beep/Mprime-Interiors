import Document, { Html, Head, Main, NextScript, type DocumentContext, type DocumentInitialProps } from 'next/document';
import StaticHead from '../components/StaticHead';

type Props = DocumentInitialProps & { bodyClass: string };

export default class MyDocument extends Document<Props> {
  static async getInitialProps(ctx: DocumentContext): Promise<Props> {
    const initial = await Document.getInitialProps(ctx);
    return { ...initial, bodyClass: '' };
  }

  render() {
    const bodyClass = (this.props.__NEXT_DATA__.props as { pageProps?: { bodyClass?: string } })?.pageProps?.bodyClass ?? '';
    return (
      <Html lang="en-GB" className="asscroll-disabled">
        <Head>
          {/* page curtain: hides full page loads, see public/assets/scripts/curtain.js */}
          <script src="/assets/scripts/curtain.js" />
          <script src="/assets/scripts/site-lists.js" />
          <StaticHead />
          {/* once entered in this tab, the loader still plays but without its Enter buttons: it closes by itself when loaded */}
          <script dangerouslySetInnerHTML={{ __html: "try{if(sessionStorage.getItem('mp-entered'))document.documentElement.classList.add('mp-entered')}catch(e){}" }} />
          <style dangerouslySetInnerHTML={{ __html: '.mp-entered .js-enter-btn,.mp-entered .js-enter-no-audio-btn{visibility:hidden!important;pointer-events:none!important}' }} />
        </Head>
        <body itemScope itemType="http://schema.org/WebPage" className={bodyClass}>
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}
