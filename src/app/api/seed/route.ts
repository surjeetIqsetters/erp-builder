import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// Default status options for columns
const defaultStatusOptions = [
  { id: '1', label: 'To Do', color: '#94a3b8' },
  { id: '2', label: 'In Progress', color: '#3b82f6' },
  { id: '3', label: 'Review', color: '#f59e0b' },
  { id: '4', label: 'Done', color: '#22c55e' },
  { id: '5', label: 'Blocked', color: '#ef4444' },
];

const priorityOptions = [
  { id: '1', label: 'Low', color: '#94a3b8' },
  { id: '2', label: 'Medium', color: '#3b82f6' },
  { id: '3', label: 'High', color: '#f59e0b' },
  { id: '4', label: 'Urgent', color: '#ef4444' },
  { id: '5', label: 'Critical', color: '#dc2626' },
];

export async function GET() {
  try {
    // Check if data already exists
    const existingUsers = await db.user.findMany();
    
    if (existingUsers.length > 0) {
      return NextResponse.json({ 
        message: 'Database already seeded',
        users: existingUsers.length 
      });
    }

    // Create demo user
    const user = await db.user.create({
      data: {
        email: 'demo@crm.com',
        name: 'Demo User',
        role: 'SUPER_ADMIN',
        avatar: null,
      },
    });

    // Create workspace
    const workspace = await db.workspace.create({
      data: {
        name: 'Sales Team',
        description: 'Sales and CRM workspace',
        color: '#10b981',
      },
    });

    // Add user to workspace
    await db.workspaceMember.create({
      data: {
        userId: user.id,
        workspaceId: workspace.id,
        role: 'SUPER_ADMIN',
      },
    });

    // Create boards
    const taskBoard = await db.board.create({
      data: {
        name: 'Project Tasks',
        description: 'Main project task board',
        type: 'TASKS',
        color: '#3b82f6',
        workspaceId: workspace.id,
        ownerId: user.id,
      },
    });

    const leadsBoard = await db.board.create({
      data: {
        name: 'Sales Leads',
        description: 'Track and manage sales leads',
        type: 'LEADS',
        color: '#8b5cf6',
        workspaceId: workspace.id,
        ownerId: user.id,
      },
    });

    const dealsBoard = await db.board.create({
      data: {
        name: 'Deals Pipeline',
        description: 'Manage deals through the pipeline',
        type: 'DEALS',
        color: '#f59e0b',
        workspaceId: workspace.id,
        ownerId: user.id,
      },
    });

    // Create columns for task board
    const statusColumn = await db.column.create({
      data: {
        title: 'Status',
        type: 'STATUS',
        width: 150,
        order: 0,
        boardId: taskBoard.id,
        config: JSON.stringify(defaultStatusOptions),
      },
    });

    const priorityColumn = await db.column.create({
      data: {
        title: 'Priority',
        type: 'DROPDOWN',
        width: 120,
        order: 1,
        boardId: taskBoard.id,
        config: JSON.stringify(priorityOptions),
      },
    });

    await db.column.create({
      data: {
        title: 'Due Date',
        type: 'DATE',
        width: 130,
        order: 2,
        boardId: taskBoard.id,
      },
    });

    await db.column.create({
      data: {
        title: 'Assignee',
        type: 'PEOPLE',
        width: 150,
        order: 3,
        boardId: taskBoard.id,
      },
    });

    // Create columns for leads board
    const leadStatusColumn = await db.column.create({
      data: {
        title: 'Lead Status',
        type: 'STATUS',
        width: 150,
        order: 0,
        boardId: leadsBoard.id,
        config: JSON.stringify([
          { id: '1', label: 'New', color: '#94a3b8' },
          { id: '2', label: 'Contacted', color: '#3b82f6' },
          { id: '3', label: 'Qualified', color: '#f59e0b' },
          { id: '4', label: 'Proposal', color: '#8b5cf6' },
          { id: '5', label: 'Won', color: '#22c55e' },
          { id: '6', label: 'Lost', color: '#ef4444' },
        ]),
      },
    });

    await db.column.create({
      data: {
        title: 'Company',
        type: 'TEXT',
        width: 200,
        order: 1,
        boardId: leadsBoard.id,
      },
    });

    await db.column.create({
      data: {
        title: 'Email',
        type: 'LINK',
        width: 200,
        order: 2,
        boardId: leadsBoard.id,
      },
    });

    // Create columns for deals board
    const dealStageColumn = await db.column.create({
      data: {
        title: 'Stage',
        type: 'STATUS',
        width: 150,
        order: 0,
        boardId: dealsBoard.id,
        config: JSON.stringify([
          { id: '1', label: 'Discovery', color: '#94a3b8' },
          { id: '2', label: 'Qualification', color: '#3b82f6' },
          { id: '3', label: 'Proposal', color: '#f59e0b' },
          { id: '4', label: 'Negotiation', color: '#8b5cf6' },
          { id: '5', label: 'Closed Won', color: '#22c55e' },
          { id: '6', label: 'Closed Lost', color: '#ef4444' },
        ]),
      },
    });

    await db.column.create({
      data: {
        title: 'Value',
        type: 'NUMBER',
        width: 120,
        order: 1,
        boardId: dealsBoard.id,
      },
    });

    await db.column.create({
      data: {
        title: 'Expected Close',
        type: 'DATE',
        width: 130,
        order: 2,
        boardId: dealsBoard.id,
      },
    });

    // Create sample items for task board
    const taskItems = [
      { name: 'Design new landing page', priority: 'HIGH', statusId: '2' },
      { name: 'Write API documentation', priority: 'MEDIUM', statusId: '1' },
      { name: 'Fix login bug', priority: 'URGENT', statusId: '3' },
      { name: 'Update dependencies', priority: 'LOW', statusId: '4' },
      { name: 'Code review PR #42', priority: 'MEDIUM', statusId: '2' },
      { name: 'Deploy to production', priority: 'HIGH', statusId: '1' },
      { name: 'Set up CI/CD pipeline', priority: 'MEDIUM', statusId: '4' },
      { name: 'Write unit tests', priority: 'HIGH', statusId: '2' },
    ];

    for (let i = 0; i < taskItems.length; i++) {
      const task = taskItems[i];
      const item = await db.item.create({
        data: {
          name: task.name,
          description: `Description for ${task.name}`,
          priority: task.priority as any,
          position: i,
          boardId: taskBoard.id,
          dueDate: new Date(Date.now() + (i + 1) * 24 * 60 * 60 * 1000),
        },
      });

      // Create column value for status
      await db.columnValue.create({
        data: {
          itemId: item.id,
          columnId: statusColumn.id,
          value: task.statusId,
        },
      });

      // Create column value for priority
      const priorityMap: Record<string, string> = {
        'LOW': '1',
        'MEDIUM': '2',
        'HIGH': '3',
        'URGENT': '4',
        'CRITICAL': '5',
      };
      await db.columnValue.create({
        data: {
          itemId: item.id,
          columnId: priorityColumn.id,
          value: priorityMap[task.priority],
        },
      });

      // Add assignee
      await db.itemAssignee.create({
        data: {
          itemId: item.id,
          userId: user.id,
        },
      });
    }

    // Create sample items for leads board
    const leadItems = [
      { name: 'John Smith', company: 'Acme Corp', statusId: '2' },
      { name: 'Sarah Johnson', company: 'TechStart Inc', statusId: '3' },
      { name: 'Mike Brown', company: 'Global Solutions', statusId: '1' },
      { name: 'Emily Davis', company: 'Innovation Labs', statusId: '4' },
      { name: 'David Wilson', company: 'Future Systems', statusId: '5' },
    ];

    for (let i = 0; i < leadItems.length; i++) {
      const lead = leadItems[i];
      const item = await db.item.create({
        data: {
          name: lead.name,
          description: `Lead from ${lead.company}`,
          priority: 'MEDIUM',
          position: i,
          boardId: leadsBoard.id,
        },
      });

      await db.columnValue.create({
        data: {
          itemId: item.id,
          columnId: leadStatusColumn.id,
          value: lead.statusId,
        },
      });
    }

    // Create sample items for deals board
    const dealItems = [
      { name: 'Enterprise License Deal', value: '50000', stageId: '3' },
      { name: 'SaaS Subscription', value: '25000', stageId: '4' },
      { name: 'Consulting Contract', value: '75000', stageId: '2' },
      { name: 'Support Package', value: '15000', stageId: '5' },
      { name: 'Custom Development', value: '120000', stageId: '1' },
    ];

    for (let i = 0; i < dealItems.length; i++) {
      const deal = dealItems[i];
      const item = await db.item.create({
        data: {
          name: deal.name,
          description: `Deal value: $${parseInt(deal.value).toLocaleString()}`,
          priority: 'HIGH',
          position: i,
          boardId: dealsBoard.id,
        },
      });

      await db.columnValue.create({
        data: {
          itemId: item.id,
          columnId: dealStageColumn.id,
          value: deal.stageId,
        },
      });
    }

    return NextResponse.json({ 
      success: true,
      message: 'Database seeded successfully',
      data: {
        user: user.email,
        workspace: workspace.name,
        boards: [taskBoard.name, leadsBoard.name, dealsBoard.name],
      }
    });
  } catch (error) {
    console.error('Seed error:', error);
    return NextResponse.json({ 
      success: false, 
      error: 'Failed to seed database' 
    }, { status: 500 });
  }
}
