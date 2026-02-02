import { Component, OnInit, Input, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';

import { ComponentMapperComponent, ProgressSpinnerService, ServerConfigService } from '@pega/angular-sdk-components';

import { ResolutionScreenComponent } from '../resolution-screen/resolution-screen.component';
import { ShoppingCardComponent } from '../shopping-card/shopping-card.component';
import { shoppingOptions } from '../utils';

@Component({
  selector: 'app-main-screen',
  templateUrl: './main-screen.component.html',
  styleUrls: ['./main-screen.component.scss'],
  standalone: true,
  imports: [CommonModule, ShoppingCardComponent, ComponentMapperComponent, ResolutionScreenComponent]
})
export class MainScreenComponent implements OnInit, OnDestroy {
  @Input() pConn$: typeof PConnect;

  shoppingOptionsList = shoppingOptions;

  showPega$ = false;
  showTriplePlayOptions$ = true;
  showResolution$ = false;
  caseID: string | null = null;

  constructor(
    private psservice: ProgressSpinnerService,
    private scservice: ServerConfigService
  ) {}

  ngOnInit(): void {
    // Automatically open the Pega create case screen for a default option
    this.onShopNow('Gold');

    // Subscribe to the EVENT_CANCEL event to handle the assignment cancellation
    PCore.getPubSubUtils().subscribe(
      PCore.getConstants().PUB_SUB_EVENTS.EVENT_CANCEL,
      () => {
        this.cancelAssignment();
      },
      'cancelAssignment'
    );

    // Subscribe to the END_OF_ASSIGNMENT_PROCESSING event to handle assignment completion
    PCore.getPubSubUtils().subscribe(
      PCore.getConstants().PUB_SUB_EVENTS.CASE_EVENTS.END_OF_ASSIGNMENT_PROCESSING,
      () => {
        this.assignmentFinished();
      },
      'endOfAssignmentProcessing'
    );
  }

  ngOnDestroy() {
    PCore.getPubSubUtils().unsubscribe(PCore.getConstants().PUB_SUB_EVENTS.EVENT_CANCEL, 'cancelAssignment');

    PCore.getPubSubUtils().unsubscribe(PCore.getConstants().PUB_SUB_EVENTS.CASE_EVENTS.END_OF_ASSIGNMENT_PROCESSING, 'endOfAssignmentProcessing');
  }

  cancelAssignment() {
    this.showTriplePlayOptions$ = false;
    this.showPega$ = true;
    this.caseID = null;
  }

  assignmentFinished() {
    this.showResolution$ = true;
    this.showPega$ = false;

    this.psservice.sendMessage(false);
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onShopNow(_sLevel: string) {
    this.showTriplePlayOptions$ = false;
    this.showPega$ = true;

    this.scservice.getSdkConfig().then(sdkConfig => {
      sdkConfig.showAssignmentProgress = false;
      sdkConfig.showNavigation = false;

      const mashupCaseType = 'SBD-SampleCo-Work-ClaimRequest';
      const options: any = {
        pageName: 'pyEmbedAssignment',
        startingFields: {}
      };

      PCore.getMashupApi()
        .createCase(mashupCaseType, PCore.getConstants().APP.APP, options)
        .then((response: any) => {
          // Extract and store the case ID from response
          const createdCaseID = response?.ID || response?.caseID || response?.pyID || null;
          if (createdCaseID) {
            this.caseID = createdCaseID;
            console.log('Case created:', createdCaseID);
          }
        })
        .catch((err: Error) => {
          console.error('Error creating case:', err);
        });
    });
  }
}
