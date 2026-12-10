import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DataTable, type ColumnDef } from '../Table';

describe('DataTable', () => {
  it('uses custom row ids when selecting rows', () => {
    const onSelectionChange = vi.fn();
    const columns: ColumnDef<{ externalId: string; name: string }>[] = [
      { accessorKey: 'name', header: 'Name' },
    ];

    render(
      <DataTable
        columns={columns}
        data={[{ externalId: 'creator-1', name: 'Creator One' }]}
        selectable
        onSelectionChange={onSelectionChange}
        getRowId={row => row.externalId}
      />,
    );

    fireEvent.click(screen.getByRole('checkbox', { name: 'Select row' }));

    expect(onSelectionChange).toHaveBeenCalledWith(['creator-1']);
  });
});
