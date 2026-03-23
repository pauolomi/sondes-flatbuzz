declare module "plotly.js-dist-min" {
  const Plotly: {
    newPlot(el: HTMLElement, data: object[], layout?: object, config?: object): void;
    purge(el: HTMLElement): void;
  };
  export default Plotly;
}
