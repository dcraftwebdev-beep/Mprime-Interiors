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
          {/* once entered in this tab, the loader is only the rotating letter cube: no robot, text or Enter buttons, and it closes by itself when loaded */}
          <script dangerouslySetInnerHTML={{ __html: "try{if(sessionStorage.getItem('mp-entered'))document.documentElement.classList.add('mp-entered')}catch(e){}" }} />
          <style
            dangerouslySetInnerHTML={{
              __html:
                '.mp-entered .js-enter-btn,.mp-entered .js-enter-no-audio-btn,.mp-entered .loader-robot,.mp-entered .loader__title,.mp-entered .loader__tagline{visibility:hidden!important;pointer-events:none!important}',
            }}
          />
          {/* nav hover outline: centred with margin:auto inside a 7rem box, so a label wider than 7rem ("Symphony of Spaces")
              spilled to the right. Give it room to centre on either side. */}
          <style dangerouslySetInnerHTML={{ __html: '.cursor__circle.fill{left:-50vw;right:-50vw}' }} />
        </Head>
        <body itemScope itemType="http://schema.org/WebPage" className={bodyClass}>
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}
