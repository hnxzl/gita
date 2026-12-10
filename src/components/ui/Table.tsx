import { cn } from '@/lib/utils';
import * as React from 'react';
import { ColumnDef, flexRender, getCoreRowModel, getSortedRowModel, getFilteredRowModel, getPaginationRowModel, useReactTable, SortingState, ColumnFiltersState, type Row } from '@tanstack/react-table';
import { ChevronDownIcon, ChevronUpIcon, ChevronRightIcon, ChevronLeftIcon } from './Icons';

export type { ColumnDef } from '@tanstack/react-table';

interface DataTableProps<TData> {
  columns: ColumnDef<TData>[];
  data: TData[];
  searchKey?: keyof TData | string;
  onRowClick?: (row: TData) => void;
  selectable?: boolean;
  selectedRows?: string[];
  onSelectionChange?: (ids: string[]) => void;
  getRowId?: (row: TData) => string;
  isLoading?: boolean;
  emptyMessage?: string;
  className?: string;
  pagination?: {
    pageSize?: number;
    showPageSizeOptions?: boolean;
    pageSizeOptions?: number[];
  };
  initialSorting?: SortingState;
  initialFilters?: ColumnFiltersState;
}

function DataTableHeader<TData>({ column, title, table }: { column: ColumnDef<TData>; title: React.ReactNode; table: ReturnType<typeof useReactTable<TData>> }) {
  const colInstance = table.getColumn(column.id);
  const canSort = colInstance?.getCanSort?.();
  const isSorted = colInstance?.getIsSorted?.();
  
  return (
    <th
      className={cn(
        'px-4 py-3.5 text-left text-[11px] font-semibold text-[#6E6760] uppercase tracking-wider bg-[#F4F1EC]',
        'border-b border-[#DCD7D0]',
        canSort && 'cursor-pointer select-none hover:bg-[#ECE7E0] transition-colors',
        colInstance?.getSize() && `w-${colInstance.getSize()}px`
      )}
      onClick={canSort ? colInstance.getToggleSortingHandler() : undefined}
      style={{ width: colInstance?.getSize() }}
    >
      <div className="flex items-center gap-2">
        <span>{title}</span>
        {canSort && (
          <span className="flex flex-col items-center justify-center h-4">
            {isSorted === 'asc' ? (
              <ChevronUpIcon size={12} className="text-primary-600" />
            ) : isSorted === 'desc' ? (
              <ChevronDownIcon size={12} className="text-primary-600" />
            ) : (
              <ChevronDownIcon size={12} className="text-neutral-300" />
            )}
          </span>
        )}
      </div>
    </th>
  );
}

function DataTableRow<TData>({ row, onClick, selected, selectable, onSelect }: { 
  row: Row<TData>;
  onClick?: (row: TData) => void;
  selected?: boolean;
  selectable?: boolean;
  onSelect?: (id: string) => void;
}) {
  return (
    <tr
      className={cn(
        'border-b border-[#ECE8E2] last:border-b-0 transition-colors',
        onClick ? 'cursor-pointer hover:bg-[#F7F4EF]' : 'hover:bg-[#FAF8F5]',
        selected && 'bg-espresso/5'
      )}
      onClick={onClick ? () => onClick(row.original) : undefined}
    >
      {selectable && (
        <td className="px-4 py-3.5">
          <input
            type="checkbox"
            checked={selected}
            onChange={() => onSelect?.(row.id)}
            onClick={(e) => e.stopPropagation()}
            className="w-4 h-4 rounded border-[#C8C2BA] text-espresso focus:ring-espresso"
            aria-label="Select row"
          />
        </td>
      )}
      {row.getVisibleCells().map((cell) => (
        <td key={cell.id} className="px-4 py-3.5 text-sm text-espresso/90">
          {flexRender(cell.column.columnDef.cell, cell.getContext())}
        </td>
      ))}
    </tr>
  );
}

function DataTablePagination<TData>({ table }: { table: ReturnType<typeof useReactTable<TData>> }) {
  const pageSize = table.getState().pagination.pageSize;
  const pageCount = table.getPageCount();
  const currentPage = table.getState().pagination.pageIndex + 1;
  const rowCount = table.getFilteredRowModel().rows.length;
  
  if (pageCount <= 1) return null;
  
  return (
    <div className="flex flex-col gap-3 border-t border-[#DCD7D0] bg-[#FAF8F5] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="text-sm text-[#6E6760]">
        Showing {(currentPage - 1) * pageSize + 1} to {Math.min(currentPage * pageSize, rowCount)} of {String(rowCount)} results
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
        <select
          value={pageSize}
          onChange={(e) => table.setPageSize(Number(e.target.value))}
          className="px-2.5 py-1.5 text-sm bg-white border border-[#C8C2BA] rounded-lg text-espresso focus:outline-none focus:ring-2 focus:ring-espresso/25 focus:border-espresso"
        >
          {[10, 20, 50, 100].map((size) => (
            <option key={size} value={size}>{size} per page</option>
          ))}
        </select>
        <button
          onClick={() => table.previousPage()}
          disabled={!table.getCanPreviousPage()}
          className="p-2 rounded-lg text-espresso hover:bg-[#EDEAE5] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          aria-label="Previous page"
        >
          <ChevronLeftIcon size={18} />
        </button>
        <span className="text-sm text-[#6E6760] px-2 tabular-nums">
          Page {currentPage} of {pageCount}
        </span>
        <button
          onClick={() => table.nextPage()}
          disabled={!table.getCanNextPage()}
          className="p-2 rounded-lg text-espresso hover:bg-[#EDEAE5] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          aria-label="Next page"
        >
          <ChevronRightIcon size={18} />
        </button>
      </div>
    </div>
  );
}

function getDefaultRowId<TData>(row: TData): string {
  if (typeof row !== 'object' || row === null || !('id' in row)) {
    throw new Error('DataTable rows must have an id or provide getRowId.');
  }
  const id = row.id;
  if (typeof id !== 'string' && typeof id !== 'number') {
    throw new Error('DataTable row ids must be strings or numbers.');
  }
  return String(id);
}

export function DataTable<TData extends object>({
  columns,
  data,
  onRowClick,
  selectable = false,
  selectedRows = [],
  onSelectionChange,
  getRowId = getDefaultRowId,
  isLoading = false,
  emptyMessage = 'No data available',
  className,
  pagination,
  initialSorting = [],
  initialFilters = [],
}: DataTableProps<TData>) {
  const table = useReactTable({
    data,
    columns,
    getRowId: (row) => getRowId(row),
    state: {
      sorting: initialSorting,
      columnFilters: initialFilters,
      pagination: { pageIndex: 0, pageSize: pagination?.pageSize || 20 },
    },
    onSortingChange: (updater) => updater,
    onColumnFiltersChange: (updater) => updater,
    onPaginationChange: (updater) => updater,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    debugTable: false,
  });

  return (
    <div className={cn('overflow-hidden rounded-xl border border-[#CCC6BE]/85 bg-[#FCFBF9] shadow-card', className)}>
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <svg className="animate-spin h-8 w-8 text-primary-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
            <path d="M12 2a10 10 0 0 1 10 10" />
          </svg>
        </div>
      ) : data.length === 0 ? (
        <div className="flex items-center justify-center h-64 text-neutral-500">
          {emptyMessage}
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full" role="grid">
              <thead>
                {table.getHeaderGroups().map((headerGroup) => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      header.isPlaceholder ? null : (
                        <DataTableHeader
                          key={header.id}
                          column={header.column}
                          title={flexRender(header.column.columnDef.header, header.getContext())}
                          table={table}
                        />
                      )
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody>
                {table.getRowModel().rows.length === 0 ? (
                  <tr>
                    <td colSpan={columns.length + (selectable ? 1 : 0)} className="px-4 py-12 text-center text-neutral-500">
                      {emptyMessage}
                    </td>
                  </tr>
                ) : (
                  table.getRowModel().rows.map((row) => (
                    <DataTableRow
                      key={getRowId(row.original)}
                      row={row}
                      onClick={onRowClick}
                      selected={selectedRows.includes(getRowId(row.original))}
                      selectable={selectable}
                      onSelect={onSelectionChange ? (id) => onSelectionChange(
                        selectedRows.includes(id) 
                          ? selectedRows.filter((x) => x !== id)
                          : [...selectedRows, id]
                      ) : undefined}
                    />
                  ))
                )}
              </tbody>
            </table>
          </div>
          {pagination && <DataTablePagination table={table} />}
        </>
      )}
    </div>
  );
}

export type { DataTableProps };