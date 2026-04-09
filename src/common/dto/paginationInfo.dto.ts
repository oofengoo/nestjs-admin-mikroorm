import { NumberValidator } from "../validators/validators.decorator";
export class PaginationInfo {
  /**
   * 当前页码
   * @example 1
   */
  @NumberValidator({
    min: 1,
    isInt: true,
  })
  pageIndex?: number;

  /**
   * 每页条数
   * @example 10
   */
  @NumberValidator({
    min: 1,
    isInt: true,
  })
  pageSize?: number;
  // @NumberValidator({
  //   min: 1,
  //   isInt: true,
  // })
  // total: number;
}
